<?php

namespace App\Support\Identity;

use App\Models\Tenant;
use App\Models\User;

final class PersonalTenantResolver
{
    public function forUser(User $user): ?Tenant
    {
        return Tenant::query()
            ->whereHas('memberships', fn ($q) => $q->where('user_id', $user->id))
            ->orderBy('created_at')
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