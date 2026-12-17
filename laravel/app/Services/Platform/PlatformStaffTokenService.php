<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\User;
use Laravel\Sanctum\PersonalAccessToken;

class PlatformStaffTokenService
{
    public const TOKEN_PREFIX = 'platform-admin:'; // pragma: allowlist secret

    public function tokenName(?string $deviceName): string
    {
        $device = is_string($deviceName) && trim($deviceName) !== ''
            ? trim($deviceName)
            : 'admin-api';

        return self::TOKEN_PREFIX.$device;
    }

    public function isPlatformAdminToken(?PersonalAccessToken $token): bool // pragma: allowlist secret
    {
        if ($token === null) {
            return false;
        }

        return str_starts_with((string) $token->name, self::TOKEN_PREFIX);
    }

    public function revokeAllPlatformTokensForUser(User $user): void
    {
        $user->tokens()
            ->where('name', 'like', self::TOKEN_PREFIX.'%')
            ->delete();
    }

    /**
     * K2 hardening (Phase K): staff deactivation invalidates all Sanctum tokens for the user.
     */
    public function revokeAllSanctumTokensForUser(User $user): void
    {
        $user->tokens()->delete();
    }
}