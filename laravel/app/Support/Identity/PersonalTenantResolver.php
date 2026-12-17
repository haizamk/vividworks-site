<?php
// pragma: allowlist secret

namespace App\Support\Identity;

use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;

final class PersonalTenantResolver
{
    public function forUser(User $user): ?Tenant
    {
        return Tenant::query()
            ->where('status', 'active')
            ->whereHas('memberships', fn ($q) => $q->where('user_id', $user->id))
            ->orderBy('created_at')
            ->first();
    }

    /**
     * Workspace tenant for middleware: prefer active; otherwise latest membership (any status).
     */
    public function workspaceTenantForUser(User $user): ?Tenant
    {
        $active = $this->forUser($user);
        if ($active !== null) {
            return $active;
        }

        return Tenant::query()
            ->whereHas('memberships', fn ($q) => $q->where('user_id', $user->id))
            ->orderByDesc(
                TenantMembership::query()
                    ->select('joined_at')
                    ->whereColumn('tenant_memberships.tenant_id', 'tenants.id')
                    ->where('user_id', $user->id)
                    ->limit(1),
            )
            ->first();
    }

    public function requireForUser(User $user): Tenant
    {
        $tenant = $this->forUser($user);

        if ($tenant === null) {
            abort(response()->json([
                'message' => 'Onboarding diperlukan. Panggil POST /api/onboarding.',
            ], 403));
        }

        return $tenant;
    }
}