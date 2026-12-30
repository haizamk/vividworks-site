<?php
// pragma: allowlist secret

namespace App\Services\Billing;

use App\Models\AiRouting\AiPlan;
use App\Models\AiRouting\UserSubscription;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

/**
 * Platform admin subscription adjustments — local entitlement rows only (no gateway refund/cancel APIs). // pragma: allowlist secret
 */
final class TenantSubscriptionAdminService // pragma: allowlist secret
{
    private const PLAN_RANKS = [
        'free' => 0,
        'starter' => 0,
        'grow' => 1,
        'pro' => 2,
        'elite' => 3,
    ];

    /**
     * @param  array{operation: string, plan_code?: ?string, ends_at?: ?string, reason?: ?string}  $input
     */
    public function adjust(User $actor, Tenant $tenant, array $input): Subscription
    {
        return $this->adjustWithContext($actor, $tenant, $input)['subscription'];
    }

    /**
     * @param  array{operation: string, plan_code?: ?string, ends_at?: ?string, reason?: ?string}  $input
     * @return array{subscription: Subscription, previous_plan_code: ?string, direction: string}
     */
    public function adjustWithContext(User $actor, Tenant $tenant, array $input): array
    {
        $operation = (string) ($input['operation'] ?? '');

        if ($operation === 'end_active') {
            return $this->endActive($tenant);
        }

        if ($operation === 'change_plan') {
            return $this->changePlan($tenant, $input);
        }

        throw ValidationException::withMessages([
            'operation' => 'Unsupported subscription adjust operation.',
        ]);
    }

    /**
     * @return array{subscription: Subscription, previous_plan_code: ?string, direction: string}
     */
    private function endActive(Tenant $tenant): array
    {
        return DB::transaction(function () use ($tenant): array {
            $active = Subscription::query()
                ->where('tenant_id', $tenant->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if ($active === null) {
                throw ValidationException::withMessages([
                    'operation' => 'No active subscription for this tenant.',
                ]);
            }

            $previousPlan = strtolower(trim((string) $active->plan_code));
            $now = now();
            $active->update([
                'status' => 'ended',
                'ends_at' => $now,
            ]);

            $this->endActiveAiSubscriptions($tenant->id, $now);

            return [
                'subscription' => $active->fresh() ?? $active,
                'previous_plan_code' => $previousPlan !== '' ? $previousPlan : null,
                'direction' => 'end',
            ];
        });
    }

    /**
     * @param  array{operation: string, plan_code?: ?string, ends_at?: ?string, reason?: ?string}  $input
     * @return array{subscription: Subscription, previous_plan_code: ?string, direction: string}
     */
    private function changePlan(Tenant $tenant, array $input): array
    {
        $rawPlan = strtolower(trim((string) ($input['plan_code'] ?? '')));
        if (! array_key_exists($rawPlan, self::PLAN_RANKS)) {
            throw ValidationException::withMessages([
                'plan_code' => 'Kod pelan tidak sah. Pilih free, starter, grow, pro atau elite.',
            ]);
        }

        // Normalize 'starter' -> 'free' in subscriptions.plan_code for compatibility with
        // OnboardingController and TenantSubscriptionEntitlementResolver.
        $targetPlan = $rawPlan === 'starter' ? 'free' : $rawPlan;

        $endsAt = null;
        if (isset($input['ends_at']) && is_string($input['ends_at']) && trim($input['ends_at']) !== '') {
            $endsAt = CarbonImmutable::parse(trim($input['ends_at']))->utc();
        }

        return DB::transaction(function () use ($tenant, $targetPlan, $endsAt): array {
            $activeRows = Subscription::query()
                ->where('tenant_id', $tenant->id)
                ->where('status', 'active')
                ->orderByDesc('starts_at')
                ->lockForUpdate()
                ->get();

            $previousSub = $activeRows->first();
            $previousPlanRaw = $previousSub !== null ? strtolower(trim((string) $previousSub->plan_code)) : null;
            $previousPlanNormalized = $previousPlanRaw === 'starter' ? 'free' : $previousPlanRaw;

            if ($previousSub !== null && $previousPlanNormalized === $targetPlan) {
                $existingEndsAt = $previousSub->ends_at?->utc();
                $sameEnds = ($existingEndsAt === null && $endsAt === null)
                    || ($existingEndsAt !== null && $endsAt !== null && $existingEndsAt->equalTo($endsAt));

                if ($sameEnds) {
                    throw ValidationException::withMessages([
                        'plan_code' => 'Akaun Perniagaan ini sudah berada pada pelan dan tarikh tamat yang sama.',
                    ]);
                }
            }

            $now = CarbonImmutable::now('UTC');

            // End ALL active rows FIRST to respect PostgreSQL partial unique index
            // `subscriptions_one_active_per_tenant`.
            foreach ($activeRows as $row) {
                $row->update([
                    'status' => 'ended',
                    'ends_at' => $now,
                ]);
            }

            $newSub = Subscription::create([
                'tenant_id' => $tenant->id,
                'plan_code' => $targetPlan,
                'status' => 'active',
                'starts_at' => $now,
                'ends_at' => $endsAt,
                'payment_provider' => 'manual_admin',
                'provider_subscription_id' => null,
                'provider_plan_id' => null,
            ]);

            $this->syncAiSubscriptions($tenant->id, $targetPlan, $newSub->id, $now, $endsAt);

            $direction = $this->resolveDirection($previousPlanNormalized, $targetPlan);

            return [
                'subscription' => $newSub->fresh() ?? $newSub,
                'previous_plan_code' => $previousPlanNormalized,
                'direction' => $direction,
            ];
        });
    }

    private function resolveDirection(?string $previousPlan, string $targetPlan): string
    {
        if ($previousPlan === null || ! array_key_exists($previousPlan, self::PLAN_RANKS)) {
            return 'upgrade';
        }

        $prevRank = self::PLAN_RANKS[$previousPlan];
        $nextRank = self::PLAN_RANKS[$targetPlan];

        if ($nextRank > $prevRank) {
            return 'upgrade';
        }
        if ($nextRank < $prevRank) {
            return 'downgrade';
        }

        return 'change';
    }

    /**
     * @return list<string>
     */
    private function resolveTenantMemberUserIds(string $tenantId): array
    {
        if (! Schema::hasTable('tenant_memberships')) {
            return [];
        }

        $owners = TenantMembership::query()
            ->where('tenant_id', $tenantId)
            ->whereRaw("LOWER(role) = 'owner'")
            ->pluck('user_id')
            ->unique()
            ->values()
            ->all();

        if ($owners !== []) {
            return $owners;
        }

        return TenantMembership::query()
            ->where('tenant_id', $tenantId)
            ->pluck('user_id')
            ->unique()
            ->values()
            ->all();
    }

    private function endActiveAiSubscriptions(string $tenantId, $now): void
    {
        if (! Schema::hasTable('user_subscriptions') || ! Schema::hasTable('tenant_memberships')) {
            return;
        }

        $userIds = $this->resolveTenantMemberUserIds($tenantId);
        if ($userIds === []) {
            return;
        }

        UserSubscription::query()
            ->whereIn('user_id', $userIds)
            ->where('status', 'active')
            ->update([
                'status' => 'ended',
                'billing_cycle_end' => $now,
            ]);
    }

    private function syncAiSubscriptions(
        string $tenantId,
        string $targetPlan,
        string $subscriptionId,
        CarbonImmutable $now,
        ?CarbonImmutable $endsAt,
    ): void {
        if (! Schema::hasTable('user_subscriptions') || ! Schema::hasTable('plans') || ! Schema::hasTable('tenant_memberships')) {
            return;
        }

        $aiPlanCode = match ($targetPlan) {
            'free' => 'starter',
            'grow' => 'grow',
            'pro' => 'pro',
            'elite' => 'elite',
            default => 'starter',
        };

        $aiPlan = AiPlan::query()->where('code', $aiPlanCode)->first();
        if ($aiPlan === null && $targetPlan === 'elite') {
            $aiPlan = AiPlan::query()->where('code', 'pro')->first();
        }
        if ($aiPlan === null) {
            return;
        }

        $userIds = $this->resolveTenantMemberUserIds($tenantId);
        if ($userIds === []) {
            return;
        }

        foreach ($userIds as $userId) {
            UserSubscription::query()
                ->where('user_id', $userId)
                ->where('status', 'active')
                ->update([
                    'status' => 'ended',
                    'billing_cycle_end' => $now,
                ]);

            UserSubscription::query()->create([
                'user_id' => $userId,
                'plan_id' => $aiPlan->id,
                'status' => 'active',
                'billing_cycle_start' => $now,
                'billing_cycle_end' => $endsAt,
                'external_sub_id' => 'manual_admin:'.$subscriptionId,
            ]);
        }
    }
}
