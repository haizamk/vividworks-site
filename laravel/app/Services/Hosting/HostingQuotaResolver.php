<?php

namespace App\Services\Hosting;

use App\Models\BillingPlan;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Schema;

final class HostingQuotaResolver
{
    /**
     * Resolve hosting disk & bandwidth quotas for a given plan_code.
     *
     * @return array{plan_code: string, disk_quota_bytes: int|null, bandwidth_quota_bytes: int|null, reset_day: int}
     */
    public function resolveForPlan(?string $planCode): array
    {
        $normalized = strtolower(trim((string) ($planCode ?? 'starter')));
        if ($normalized === '') {
            $normalized = 'starter';
        }
        if ($normalized === 'free') {
            $lookup = 'starter';
        } else {
            $lookup = $normalized;
        }

        $planRow = null;
        if (Schema::hasTable('billing_plans') && Schema::hasColumn('billing_plans', 'disk_quota_bytes')) {
            $planRow = BillingPlan::query()->find($lookup);
        }

        $fallback = (array) config("hosting-usage.plan_quotas.{$normalized}", config('hosting-usage.plan_quotas.starter', []));

        if ($lookup === 'elite' || $lookup === 'agency') {
            return [
                'plan_code' => 'elite',
                'disk_quota_bytes' => null,
                'bandwidth_quota_bytes' => null,
                'reset_day' => (int) config('hosting-usage.reset_day', 1),
            ];
        }

        $diskQuota = $planRow !== null && $planRow->disk_quota_bytes !== null
            ? (int) $planRow->disk_quota_bytes
            : (isset($fallback['disk_quota_bytes']) ? (int) $fallback['disk_quota_bytes'] : null);

        $bwQuota = $planRow !== null && $planRow->bandwidth_quota_bytes !== null
            ? (int) $planRow->bandwidth_quota_bytes
            : (isset($fallback['bandwidth_quota_bytes']) ? (int) $fallback['bandwidth_quota_bytes'] : null);

        return [
            'plan_code' => $lookup,
            'disk_quota_bytes' => $diskQuota,
            'bandwidth_quota_bytes' => $bwQuota,
            'reset_day' => 1, // GOSME-D2-OD-01 uniform monthly cycle
        ];
    }

    /**
     * Compute current monthly cycle boundaries in Asia/Kuala_Lumpur (MYT / UTC+8)
     * per Owner Decision GOSME-D2-OD-01.
     *
     * @return array{
     *     period_key: string,
     *     period_start: CarbonImmutable,
     *     period_end: CarbonImmutable,
     *     reset_at: CarbonImmutable,
     *     period_label: string
     * }
     */
    public function currentCycle(?CarbonImmutable $now = null): array
    {
        $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');
        $ref = ($now ?? CarbonImmutable::now($tz))->setTimezone($tz);
        $start = $ref->startOfMonth();
        $end = $ref->endOfMonth();
        $resetAt = $start->addMonth();

        $monthsMs = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mac', 4 => 'Apr',
            5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Ogo',
            9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Dis',
        ];
        $monthLabel = $monthsMs[(int) $start->month] ?? $start->format('M');
        $label = sprintf('1 %s - %d %s %d', $monthLabel, $end->day, $monthLabel, $start->year);

        return [
            'period_key' => $start->format('Y-m'),
            'period_start' => $start,
            'period_end' => $end,
            'reset_at' => $resetAt,
            'period_label' => $label,
        ];
    }
}
