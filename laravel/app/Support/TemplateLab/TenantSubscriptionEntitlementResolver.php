<?php

namespace App\Support\TemplateLab;

use App\Models\Subscription;

/**
 * Option C hybrid entitlement (TMPL-ASSOC-1 v1.3): one active subscription row;
 * design-gen package must match plan_code; only free/grow map to Starter/Grow.
 */
final class TenantSubscriptionEntitlementResolver
{
    /**
     * @return array{tier: TemplateProductTier}|array{errors: array<string, string>}
     */
    public function resolveForProjectCreate(string $tenantId): array
    {
        $planCode = $this->soleActivePlanCode($tenantId);
        if (is_array($planCode)) {
            return $planCode;
        }

        return $this->mapPlanCodeToTier($planCode);
    }

    /**
     * @return array{tier: TemplateProductTier, plan_code: string}|array{errors: array<string, string>}
     */
    public function resolveForDesignGeneration(string $tenantId, string $package): array
    {
        $planCode = $this->soleActivePlanCode($tenantId);
        if (is_array($planCode)) {
            return $planCode;
        }

        if ($package !== $planCode) {
            return [
                'errors' => [
                    'package' => 'package must match the active subscription plan.',
                ],
            ];
        }

        $tier = $this->mapPlanCodeToTier($planCode);
        if (isset($tier['errors'])) {
            return $tier;
        }

        return [
            'tier' => $tier['tier'],
            'plan_code' => $planCode,
        ];
    }

    /**
     * @return string|array{errors: array<string, string>}
     */
    private function soleActivePlanCode(string $tenantId): string|array
    {
        $active = Subscription::query()
            ->where('tenant_id', $tenantId)
            ->where('status', 'active')
            ->get(['plan_code']);

        if ($active->isEmpty()) {
            return [
                'errors' => [
                    'entitlement' => 'No active subscription exists for this tenant.',
                ],
            ];
        }

        if ($active->count() > 1) {
            return [
                'errors' => [
                    'entitlement' => 'Multiple active subscriptions exist for this tenant.',
                ],
            ];
        }

        return (string) $active->first()->plan_code;
    }

    /**
     * @return array{tier: TemplateProductTier}|array{errors: array<string, string>}
     */
    private function mapPlanCodeToTier(string $planCode): array
    {
        return match ($planCode) {
            'free' => ['tier' => TemplateProductTier::Starter],
            'grow' => ['tier' => TemplateProductTier::Grow],
            'pro', 'elite' => [
                'errors' => [
                    'entitlement' => 'Pro and Elite template policy is not available.',
                ],
            ],
            default => [
                'errors' => [
                    'entitlement' => 'Subscription plan is not recognized for template association.',
                ],
            ],
        };
    }
}