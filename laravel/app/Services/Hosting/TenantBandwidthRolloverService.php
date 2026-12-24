<?php

namespace App\Services\Hosting;

use App\Models\TenantHostingUsage;
use App\Models\TenantHostingUsageMonthly;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Implements GOSME-D2-OD-01:
 * - Uniform monthly reset on the 1st of every month at 00:00 MYT (Asia/Kuala_Lumpur / UTC+8)
 * - Applies to Starter, Grow, Pro, and Elite
 * - Archives previous month's usage before resetting bandwidth_used_bytes to 0
 * - Disk Space is NEVER reset
 * - Strictly idempotent via last_bandwidth_rollover_period guard + UNIQUE (tenant_id, period_key)
 */
final class TenantBandwidthRolloverService
{
    public function __construct(
        private HostingQuotaResolver $quotaResolver,
    ) {}

    /**
     * Rollover a single tenant's bandwidth cycle idempotently.
     *
     * @return bool true if rollover was applied; false if skipped (already rolled over for closing period)
     */
    public function rolloverTenant(
        string $tenantId,
        ?CarbonImmutable $now = null,
        ?int $closingBandwidthOverride = null,
        ?int $newPeriodBandwidthOverride = null,
    ): bool {
        $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');
        $ref = ($now ?? CarbonImmutable::now($tz))->setTimezone($tz);

        $cycle = $this->quotaResolver->currentCycle($ref);
        $closingPeriod = $cycle['period_start']->subMonth()->format('Y-m');

        return DB::transaction(function () use ($tenantId, $cycle, $closingPeriod, $ref, $closingBandwidthOverride, $newPeriodBandwidthOverride): bool {
            $usage = TenantHostingUsage::query()->lockForUpdate()->find($tenantId);
            if ($usage === null) {
                TenantHostingUsage::query()->create([
                    'tenant_id' => $tenantId,
                    'disk_used_bytes' => 0,
                    'disk_releases_bytes' => 0,
                    'disk_media_bytes' => 0,
                    'bandwidth_used_bytes' => max(0, $newPeriodBandwidthOverride ?? 0),
                    'bandwidth_period_start' => $cycle['period_start']->toDateString(),
                    'bandwidth_period_end' => $cycle['period_end']->toDateString(),
                    'bandwidth_reset_at' => $cycle['reset_at']->utc(),
                    'last_bandwidth_rollover_period' => $closingPeriod,
                ]);

                return true;
            }

            // Idempotency guard: skip if closing month was already archived & reset.
            if ($usage->last_bandwidth_rollover_period === $closingPeriod) {
                return false;
            }

            // Archive closing period using UNIQUE (tenant_id, period_key) safety.
            $existingArchive = TenantHostingUsageMonthly::query()
                ->where('tenant_id', $tenantId)
                ->where('period_key', $closingPeriod)
                ->first();

            if ($existingArchive === null) {
                TenantHostingUsageMonthly::query()->create([
                    'id' => (string) Str::uuid(),
                    'tenant_id' => $tenantId,
                    'period_key' => $closingPeriod,
                    'disk_used_bytes' => (int) $usage->disk_used_bytes,
                    'bandwidth_used_bytes' => max(0, $closingBandwidthOverride ?? (int) $usage->bandwidth_used_bytes),
                    'closed_at' => $ref->utc(),
                ]);
            }

            // Reset ONLY bandwidth; Disk Space is cumulative and NEVER reset.
            $usage->forceFill([
                'bandwidth_used_bytes' => max(0, $newPeriodBandwidthOverride ?? 0),
                'bandwidth_period_start' => $cycle['period_start']->toDateString(),
                'bandwidth_period_end' => $cycle['period_end']->toDateString(),
                'bandwidth_reset_at' => $cycle['reset_at']->utc(),
                'last_bandwidth_rollover_period' => $closingPeriod,
            ])->save();

            return true;
        });
    }

    /**
     * @param  array<string, int>  $closingBandwidthOverrides
     * @param  array<string, int>  $newPeriodBandwidthOverrides
     * @return array{processed: int, skipped: int}
     */
    public function rolloverAll(
        ?CarbonImmutable $now = null,
        array $closingBandwidthOverrides = [],
        array $newPeriodBandwidthOverrides = [],
    ): array {
        $processed = 0;
        $skipped = 0;

        TenantHostingUsage::query()->select(['tenant_id'])->chunkById(100, function ($rows) use (
            $now,
            $closingBandwidthOverrides,
            $newPeriodBandwidthOverrides,
            &$processed,
            &$skipped,
        ): void {
            foreach ($rows as $row) {
                $tenantId = (string) $row->tenant_id;
                $closingOverride = array_key_exists($tenantId, $closingBandwidthOverrides)
                    ? $closingBandwidthOverrides[$tenantId]
                    : null;
                $newOverride = array_key_exists($tenantId, $newPeriodBandwidthOverrides)
                    ? $newPeriodBandwidthOverrides[$tenantId]
                    : null;

                if ($this->rolloverTenant($tenantId, $now, $closingOverride, $newOverride)) {
                    $processed++;
                } else {
                    $skipped++;
                }
            }
        }, 'tenant_id');

        return [
            'processed' => $processed,
            'skipped' => $skipped,
        ];
    }
}
