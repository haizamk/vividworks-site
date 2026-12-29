<?php

namespace App\Services\DatabaseHosting;

use App\Models\BillingPlan;
use App\Models\DatabaseHosting\DatabaseQuota;
use App\Models\Subscription;
use Illuminate\Support\Facades\Schema;

final class DatabaseQuotaResolver
{
    /**
     * @return array{
     *   plan_code: string,
     *   source: string,
     *   max_databases: int,
     *   max_storage_bytes: int,
     *   max_connections_per_db: int,
     *   allow_external_access: bool,
     *   grace_until: string|null
     * }
     */
    public function resolveForTenant(string $tenantId): array
    {
        $activePlanCode = Subscription::query()
            ->where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $planCode = strtolower(trim((string) ($activePlanCode ?: 'starter')));

        $override = null;
        if (Schema::hasTable('database_quotas')) {
            $override = DatabaseQuota::query()->where('tenant_id', $tenantId)->first();
        }

        if ($override !== null) {
            return [
                'plan_code' => $override->plan_code ?: $planCode,
                'source' => 'tenant_override',
                'max_databases' => (int) $override->max_databases,
                'max_storage_bytes' => (int) $override->max_storage_bytes,
                'max_connections_per_db' => (int) $override->max_connections_per_db,
                'allow_external_access' => (bool) $override->allow_external_access,
                'grace_until' => $override->grace_until?->toIso8601String(),
            ];
        }

        if (Schema::hasTable('billing_plans') && Schema::hasColumn('billing_plans', 'max_databases')) {
            $plan = BillingPlan::query()->find($planCode);
            if ($plan !== null && $plan->max_databases !== null) {
                return [
                    'plan_code' => $planCode,
                    'source' => 'billing_plan',
                    'max_databases' => (int) $plan->max_databases,
                    'max_storage_bytes' => (int) ($plan->database_storage_quota_bytes ?? 0),
                    'max_connections_per_db' => (int) ($plan->database_max_connections ?? 0),
                    'allow_external_access' => (bool) ($plan->database_external_access ?? false),
                    'grace_until' => null,
                ];
            }
        }

        $defaults = config('database-hosting.plan_defaults', []);
        $tier = $defaults[$planCode] ?? $defaults['starter'] ?? [
            'max_databases' => 0,
            'max_storage_bytes' => 0,
            'max_connections_per_db' => 0,
            'allow_external_access' => false,
        ];

        return [
            'plan_code' => $planCode,
            'source' => 'config_default',
            'max_databases' => (int) $tier['max_databases'],
            'max_storage_bytes' => (int) $tier['max_storage_bytes'],
            'max_connections_per_db' => (int) $tier['max_connections_per_db'],
            'allow_external_access' => (bool) $tier['allow_external_access'],
            'grace_until' => null,
        ];
    }

    public function computeUsagePercent(int $usedBytes, int $quotaBytes): float
    {
        if ($quotaBytes <= 0) {
            return $usedBytes > 0 ? 100.0 : 0.0;
        }

        return round(($usedBytes / $quotaBytes) * 100, 2);
    }
}
