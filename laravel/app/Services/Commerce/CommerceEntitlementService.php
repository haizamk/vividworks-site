<?php

namespace App\Services\Commerce;

use App\Models\Subscription;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\Schema;

final class CommerceEntitlementService
{
    /**
     * @return array{enabled: bool, allowed: bool, plan_code: string, max_products: int}
     */
    public function forTenant(string $tenantId): array
    {
        $enabled = (bool) config('commerce.enabled', true);
        $planCode = $this->resolvePlanCode($tenantId);
        $allowedPlans = array_map(
            static fn ($code): string => strtolower(trim((string) $code)),
            (array) config('commerce.allowed_plans', ['pro', 'professional', 'elite', 'business']),
        );

        $allowed = $enabled && in_array($planCode, $allowedPlans, true);
        $maxProductsMap = (array) config('commerce.max_products_by_plan', []);
        $maxProducts = $allowed ? (int) ($maxProductsMap[$planCode] ?? 300) : 0;

        return [
            'enabled' => $enabled,
            'allowed' => $allowed,
            'plan_code' => $planCode,
            'max_products' => $maxProducts,
        ];
    }

    /**
     * @return array{enabled: bool, allowed: bool, plan_code: string, max_products: int}
     */
    public function assertAllowed(string $tenantId): array
    {
        $entitlement = $this->forTenant($tenantId);
        if (! $entitlement['allowed']) {
            throw new HttpResponseException(response()->json([
                'message' => 'Modul Perniagaan tersedia secara eksklusif untuk Pelan Pro & Elite.',
                'code' => 'commerce_plan_required',
                'plan_code' => $entitlement['plan_code'],
            ], 403));
        }

        return $entitlement;
    }

    public function resolvePlanCode(string $tenantId): string
    {
        if (! Schema::hasTable('subscriptions')) {
            return 'starter';
        }

        $plan = Subscription::query()
            ->where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $normalized = strtolower(trim((string) ($plan ?: 'starter')));

        return $normalized !== '' ? $normalized : 'starter';
    }
}
