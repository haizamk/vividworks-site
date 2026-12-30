<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

use App\Models\AiRouting\AiJob;
use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\UserQuotaLedger;
use App\Models\AiRouting\UserSubscription;
use App\Models\Project;
use App\Models\Subscription;
use App\Models\TenantMembership;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class AiQuotaLedgerService
{
    public const MYT_TIMEZONE = 'Asia/Kuala_Lumpur';

    private const PLAN_RANKS = [
        'free' => 0,
        'starter' => 0,
        'grow' => 1,
        'pro' => 2,
        'elite' => 3,
    ];

    /**
     * @return array{plan: AiPlan, subscription: ?UserSubscription}
     */
    public function resolveActivePlanAndSubscription(User $user): array
    {
        $subscription = UserSubscription::query()
            ->with('plan')
            ->where('user_id', $user->getKey())
            ->where('status', 'active')
            ->orderByDesc('billing_cycle_start')
            ->first();

        $bestPlan = $subscription?->plan;
        $bestRank = $bestPlan !== null ? (self::PLAN_RANKS[strtolower($bestPlan->code)] ?? 0) : -1;

        // Also respect tenant-level active `subscriptions` rows (e.g. tenants upgraded
        // before user_subscriptions syncing was introduced).
        if (Schema::hasTable('tenant_memberships') && Schema::hasTable('subscriptions')) {
            $tenantIds = TenantMembership::query()
                ->where('user_id', $user->getKey())
                ->pluck('tenant_id')
                ->all();

            if ($tenantIds !== []) {
                $tenantSubs = Subscription::query()
                    ->whereIn('tenant_id', $tenantIds)
                    ->where('status', 'active')
                    ->orderByDesc('starts_at')
                    ->get(['plan_code', 'starts_at', 'ends_at']);

                foreach ($tenantSubs as $tSub) {
                    $rawCode = strtolower(trim((string) $tSub->plan_code));
                    $tRank = self::PLAN_RANKS[$rawCode] ?? 0;
                    if ($tRank > $bestRank) {
                        $aiCode = match ($rawCode) {
                            'free', 'starter' => 'starter',
                            'grow' => 'grow',
                            'pro' => 'pro',
                            'elite' => 'elite',
                            default => 'starter',
                        };
                        $candidate = AiPlan::query()->where('code', $aiCode)->first();
                        if ($candidate === null && $rawCode === 'elite') {
                            $candidate = AiPlan::query()->where('code', 'pro')->first();
                        }
                        if ($candidate !== null) {
                            $bestPlan = $candidate;
                            $bestRank = $tRank;
                        }
                    }
                }
            }
        }

        if ($bestPlan !== null) {
            return [
                'plan' => $bestPlan,
                'subscription' => $subscription,
            ];
        }

        $starter = AiPlan::query()->where('code', 'starter')->firstOrFail();

        return [
            'plan' => $starter,
            'subscription' => null,
        ];
    }

    /**
     * Atomically reserve quota and create an AiJob (idempotent by user_id + idempotency_key).
     *
     * @param  array<string, mixed>  $routingSnapshot
     * @return array{job: AiJob, reused: bool}
     *
     * @throws ValidationException
     */
    public function reserveForJob(
        User $user,
        string $capability,
        string $idempotencyKey,
        array $routingSnapshot,
        ?string $websiteId = null,
        ?CarbonImmutable $now = null,
    ): array {
        $clock = ($now ?? CarbonImmutable::now('UTC'))->utc();
        $userId = (string) $user->getKey();

        return DB::transaction(function () use ($user, $userId, $capability, $idempotencyKey, $routingSnapshot, $websiteId, $clock): array {
            // 1. Idempotency check first — never double-reserve for duplicate key.
            $existing = AiJob::query()
                ->where('user_id', $userId)
                ->where('idempotency_key', $idempotencyKey)
                ->first();
            if ($existing !== null) {
                return ['job' => $existing, 'reused' => true];
            }

            // Serialize active_cap checks per user inside transaction.
            User::query()->whereKey($userId)->lockForUpdate()->firstOrFail();

            ['plan' => $plan, 'subscription' => $subscription] = $this->resolveActivePlanAndSubscription($user);

            /** @var list<array{id: int, bucket: string, period_key: string}> $reservedLedgers */
            $reservedLedgers = [];

            if ($capability === 'website_create') {
                if ($plan->website_quota_mode === 'lifetime') {
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'website_create_lifetime',
                        'lifetime',
                        $plan->max_websites,
                        null,
                        "Had kuota bina laman web sepanjang hayat ({$plan->max_websites}) telah dicapai.",
                    );
                } else {
                    $activeCount = $this->countActiveWebsitesForUser($userId);
                    $inFlightCount = AiJob::query()
                        ->where('user_id', $userId)
                        ->where('capability', 'website_create')
                        ->whereIn('status', ['queued', 'processing'])
                        ->where('quota_state', 'reserved')
                        ->count();

                    if (($activeCount + $inFlightCount) >= $plan->max_websites) {
                        throw ValidationException::withMessages([
                            'quota' => ["Had maksimum laman web aktif bagi pelan {$plan->name} ({$plan->max_websites}) telah dicapai."],
                        ]);
                    }
                }
            } elseif ($capability === 'website_edit') {
                $mytNow = $clock->setTimezone(self::MYT_TIMEZONE);

                // Deadlock-free fixed order: lifetime FIRST, then monthly MYT.
                if ($plan->ai_edit_lifetime_limit !== null) {
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'ai_edit_lifetime',
                        'lifetime',
                        $plan->ai_edit_lifetime_limit,
                        null,
                        "Had kuota AI Re-Edit sepanjang hayat ({$plan->ai_edit_lifetime_limit}) telah dicapai.",
                    );
                }

                if ($plan->ai_edit_monthly_limit !== null) {
                    $periodKey = 'month:'.$mytNow->format('Y-m');
                    $resetsAt = $mytNow->startOfMonth()->addMonth()->utc();
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'ai_edit_monthly_myt',
                        $periodKey,
                        $plan->ai_edit_monthly_limit,
                        $resetsAt,
                        "Had kuota AI Re-Edit bulanan ({$plan->ai_edit_monthly_limit}/bulan MYT) telah dicapai.",
                    );
                }

                if ($plan->ai_edit_daily_limit !== null) {
                    $periodKey = 'day:'.$mytNow->format('Y-m-d');
                    $resetsAt = $mytNow->startOfDay()->addDay()->utc();
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'ai_edit_daily_myt',
                        $periodKey,
                        $plan->ai_edit_daily_limit,
                        $resetsAt,
                        "Had kuota AI Re-Edit harian ({$plan->ai_edit_daily_limit}/hari MYT) telah dicapai.",
                    );
                }
            } elseif ($capability === 'image') {
                if ($plan->image_quota_mode === 'billing_cycle') {
                    if ($subscription !== null) {
                        $cycleStart = $subscription->billing_cycle_start->utc();
                        $periodKey = 'cycle:'.$cycleStart->format('Y-m-d');
                        $resetsAt = $subscription->billing_cycle_end?->utc();
                    } else {
                        // Safe monthly MYT cycle fallback for Pro/Grow tenants without a user_subscriptions row.
                        $mytNow = $clock->setTimezone(self::MYT_TIMEZONE);
                        $periodKey = 'month:'.$mytNow->format('Y-m');
                        $resetsAt = $mytNow->startOfMonth()->addMonth()->utc();
                    }
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'image_cycle',
                        $periodKey,
                        $plan->image_quota_limit,
                        $resetsAt,
                        "Had kuota penjanaan imej bulanan ({$plan->image_quota_limit}/bulan) telah dicapai.",
                    );
                } else {
                    $reservedLedgers[] = $this->reserveBucket(
                        $userId,
                        'image_lifetime',
                        'lifetime',
                        $plan->image_quota_limit,
                        null,
                        "Had kuota penjanaan imej sepanjang hayat ({$plan->image_quota_limit}) telah dicapai.",
                    );
                }
            }

            $baseTtl = max(30, (int) config('ai-routing.job_ttl_seconds', 240));
            $primaryTimeoutMs = (int) ($routingSnapshot['primary_timeout_ms'] ?? 0);
            $backupTimeoutMs = (int) ($routingSnapshot['backup_timeout_ms'] ?? 0);
            $routingTtl = ($primaryTimeoutMs > 0 || $backupTimeoutMs > 0)
                ? (int) ceil(($primaryTimeoutMs + $backupTimeoutMs) / 1000) + 60
                : 0;
            $ttl = max($baseTtl, $routingTtl);

            try {
                $job = AiJob::query()->create([
                    'id' => (string) Str::uuid(),
                    'user_id' => $userId,
                    'website_id' => $websiteId,
                    'plan_code' => $plan->code,
                    'capability' => $capability,
                    'idempotency_key' => $idempotencyKey,
                    'status' => 'queued',
                    'quota_state' => 'reserved',
                    'reserved_ledgers' => $reservedLedgers,
                    'routing_snapshot' => $routingSnapshot,
                    'used_fallback' => false,
                    'total_cost_usd' => 0,
                    'expires_at' => $clock->addSeconds($ttl),
                ]);
            } catch (QueryException $exception) {
                $existingAfterRace = AiJob::query()
                    ->where('user_id', $userId)
                    ->where('idempotency_key', $idempotencyKey)
                    ->first();
                if ($existingAfterRace !== null) {
                    throw $exception;
                }
                throw $exception;
            }

            return ['job' => $job, 'reused' => false];
        });
    }

    /**
     * Atomically convert reserved_count -> used_count across all reserved ledger buckets.
     */
    public function commitJob(AiJob $job): void
    {
        DB::transaction(function () use ($job): void {
            $locked = AiJob::query()->whereKey($job->id)->lockForUpdate()->first();
            if ($locked === null || $locked->quota_state !== 'reserved') {
                return;
            }

            $ledgerIds = $this->extractSortedLedgerIds($locked->reserved_ledgers ?? []);
            foreach ($ledgerIds as $ledgerId) {
                $ledger = UserQuotaLedger::query()->whereKey($ledgerId)->lockForUpdate()->first();
                if ($ledger === null) {
                    continue;
                }
                $ledger->reserved_count = max(0, $ledger->reserved_count - 1);
                $ledger->used_count = $ledger->used_count + 1;
                $ledger->save();
            }

            $locked->quota_state = 'committed';
            $locked->save();
        });
    }

    /**
     * Atomically release reserved_count across all reserved ledger buckets.
     */
    public function releaseJob(AiJob $job): void
    {
        DB::transaction(function () use ($job): void {
            $locked = AiJob::query()->whereKey($job->id)->lockForUpdate()->first();
            if ($locked === null || $locked->quota_state !== 'reserved') {
                return;
            }

            $ledgerIds = $this->extractSortedLedgerIds($locked->reserved_ledgers ?? []);
            foreach ($ledgerIds as $ledgerId) {
                $ledger = UserQuotaLedger::query()->whereKey($ledgerId)->lockForUpdate()->first();
                if ($ledger === null) {
                    continue;
                }
                $ledger->reserved_count = max(0, $ledger->reserved_count - 1);
                $ledger->save();
            }

            $locked->quota_state = 'released';
            $locked->save();
        });
    }

    /**
     * @return array{id: int, bucket: string, period_key: string}
     *
     * @throws ValidationException
     */
    private function reserveBucket(
        string $userId,
        string $bucket,
        string $periodKey,
        int $quotaLimit,
        ?CarbonImmutable $resetsAt,
        string $errorMessage,
    ): array {
        $ledger = UserQuotaLedger::query()->firstOrCreate(
            [
                'user_id' => $userId,
                'bucket' => $bucket,
                'period_key' => $periodKey,
            ],
            [
                'quota_limit' => $quotaLimit,
                'used_count' => 0,
                'reserved_count' => 0,
                'resets_at' => $resetsAt,
            ],
        );

        // Keep quota_limit aligned with the user's current plan limit after manual upgrades/downgrades
        // without violating the PostgreSQL CHECK (used_count + reserved_count <= quota_limit).
        $effectiveLimit = max($quotaLimit, (int) $ledger->used_count + (int) $ledger->reserved_count);
        if ((int) $ledger->quota_limit !== $effectiveLimit) {
            DB::table('user_quota_ledgers')
                ->where('id', $ledger->id)
                ->update([
                    'quota_limit' => $effectiveLimit,
                    'updated_at' => CarbonImmutable::now('UTC'),
                ]);
        }

        $affected = DB::table('user_quota_ledgers')
            ->where('id', $ledger->id)
            ->whereRaw('(used_count + reserved_count) < quota_limit')
            ->update([
                'reserved_count' => DB::raw('reserved_count + 1'),
                'updated_at' => CarbonImmutable::now('UTC'),
            ]);

        if ($affected === 0) {
            throw ValidationException::withMessages([
                'quota' => [$errorMessage],
            ]);
        }

        return [
            'id' => (int) $ledger->id,
            'bucket' => $bucket,
            'period_key' => $periodKey,
        ];
    }

    private function countActiveWebsitesForUser(string $userId): int
    {
        if (! Schema::hasTable('projects')) {
            return 0;
        }

        $tenantIds = Schema::hasTable('tenant_memberships')
            ? TenantMembership::query()->where('user_id', $userId)->pluck('tenant_id')->all()
            : [];

        return Project::query()
            ->where(function ($query) use ($userId, $tenantIds): void {
                $query->where('created_by_user_id', $userId);
                if ($tenantIds !== []) {
                    $query->orWhereIn('tenant_id', $tenantIds);
                }
            })
            ->count();
    }

    /**
     * @param  list<array{id?: int|string}>  $reservedLedgers
     * @return list<int>
     */
    private function extractSortedLedgerIds(array $reservedLedgers): array
    {
        $ids = [];
        foreach ($reservedLedgers as $entry) {
            if (isset($entry['id']) && is_numeric($entry['id'])) {
                $ids[] = (int) $entry['id'];
            }
        }
        sort($ids);

        return array_values(array_unique($ids));
    }
}
