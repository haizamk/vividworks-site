<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\TenantHostingUsage;
use App\Models\TenantHostingUsageMonthly;
use App\Services\Hosting\HostingQuotaResolver;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class TenantHostingUsageController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        HostingQuotaResolver $quotaResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->forUser($request->user());
        if ($tenant === null) {
            return response()->json([
                'message' => 'Onboarding diperlukan. Panggil POST /api/onboarding.',
            ], 404);
        }

        $planCode = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $quotas = $quotaResolver->resolveForPlan($planCode);
        $cycle = $quotaResolver->currentCycle();

        $usageRow = null;
        if (Schema::hasTable('tenant_hosting_usage')) {
            $usageRow = TenantHostingUsage::query()->find($tenant->id);
        }

        $diskAvailable = $usageRow !== null && $usageRow->disk_reconciled_at !== null;
        $diskUsed = $diskAvailable ? (int) $usageRow->disk_used_bytes : null;
        $diskQuota = $quotas['disk_quota_bytes'];

        // Observe-only unless HOSTING_USAGE_ENFORCEMENT_ENABLED=true explicitly.
        $enforcementEnabled = (bool) config('hosting-usage.enforcement_enabled', false);
        $uploadBlocked = $enforcementEnabled
            && $diskAvailable
            && $diskQuota !== null
            && $diskUsed !== null
            && $diskUsed >= $diskQuota;

        $bandwidthEnabled = (bool) config('hosting-usage.bandwidth_enabled', false);
        $bandwidthSource = (string) config('hosting-usage.bandwidth_source', 'none');
        $bandwidthAvailable = $bandwidthEnabled
            && in_array($bandwidthSource, ['cloudflare_graphql', 'cloudflare'], true)
            && $usageRow !== null
            && $usageRow->bandwidth_period_start !== null;

        $history = [];
        if (Schema::hasTable('tenant_hosting_usage_monthly')) {
            $monthsMs = [
                '01' => 'Januari', '02' => 'Februari', '03' => 'Mac', '04' => 'April',
                '05' => 'Mei', '06' => 'Jun', '07' => 'Julai', '08' => 'Ogos',
                '09' => 'September', '10' => 'Oktober', '11' => 'November', '12' => 'Disember',
            ];

            $rows = TenantHostingUsageMonthly::query()
                ->where('tenant_id', $tenant->id)
                ->orderByDesc('period_key')
                ->limit(12)
                ->get();

            foreach ($rows as $row) {
                $parts = explode('-', (string) $row->period_key);
                $label = count($parts) === 2
                    ? ($monthsMs[$parts[1]] ?? $parts[1]).' '.$parts[0]
                    : (string) $row->period_key;

                $history[] = [
                    'period' => $label,
                    'disk_used_bytes' => (int) $row->disk_used_bytes,
                    'bandwidth_used_bytes' => (int) $row->bandwidth_used_bytes,
                ];
            }
        }

        $overallStatus = ($diskAvailable || $bandwidthAvailable || $history !== [])
            ? 'available'
            : 'unavailable';

        return response()->json([
            'status' => $overallStatus,
            'plan_code' => $quotas['plan_code'],
            'disk' => [
                'available' => $diskAvailable,
                'used_bytes' => $diskUsed,
                'quota_bytes' => $diskQuota,
                'updated_at' => $diskAvailable ? $usageRow->disk_reconciled_at?->toIso8601String() : null,
                'upload_blocked' => $uploadBlocked,
            ],
            'bandwidth' => [
                'available' => $bandwidthAvailable,
                'used_bytes' => $bandwidthAvailable ? (int) $usageRow->bandwidth_used_bytes : null,
                'quota_bytes' => $quotas['bandwidth_quota_bytes'],
                'period_label' => $cycle['period_label'],
                'reset_at' => $cycle['reset_at']->utc()->toIso8601String(),
            ],
            'history' => $history,
        ]);
    }
}
