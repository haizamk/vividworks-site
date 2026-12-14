<?php

namespace App\Support\Entitlements;

use App\Models\Generation;
use App\Models\Project;

/**
 * ENT-FREE-1 enforcement for plan_code {@see config('free-plan-entitlements.plan_code')}.
 *
 * @see docs/governance/GOSME-OD-3-FREE-PLAN-QUOTAS-2026-12-14.md
 */
final class FreePlanEntitlementEnforcer
{
    /**
     * @return array<string, string>
     */
    public function validateForDesignGeneration(string $tenantId, string $planCode, int $pageCount): array
    {
        $config = config('free-plan-entitlements');
        $freePlan = (string) ($config['plan_code'] ?? 'free');

        if ($planCode !== $freePlan) {
            return [];
        }

        $errors = [];

        $minPages = (int) ($config['page_count']['min'] ?? 1);
        $maxPages = (int) ($config['page_count']['max'] ?? 3);

        if ($pageCount < $minPages || $pageCount > $maxPages) {
            $errors['page_count'] = sprintf(
                'page_count must be between %d and %d for the free plan.',
                $minPages,
                $maxPages,
            );
        }

        $maxGenerations = (int) ($config['design_generation']['max_per_tenant'] ?? 1);
        $existing = $this->acceptedGenerationCountForTenant($tenantId);

        if ($existing >= $maxGenerations) {
            $errors['quota.generation'] =
                'Kuota penjanaan reka bentuk pelan percuma telah digunakan (maksimum '.$maxGenerations.' bagi akaun ini).';
        }

        return $errors;
    }

    private function acceptedGenerationCountForTenant(string $tenantId): int
    {
        $projectIds = Project::query()
            ->where('tenant_id', $tenantId)
            ->pluck('project_id');

        if ($projectIds->isEmpty()) {
            return 0;
        }

        return Generation::query()
            ->whereIn('project_id', $projectIds)
            ->count();
    }
}