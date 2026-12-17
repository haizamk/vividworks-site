<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;

final class PlatformAuthorizer
{
    public const ACCOUNT_STATUS_ACTIVE = 'active';

    public const ACCOUNT_STATUS_SUSPENDED = 'suspended';

    public const STAFF_STATUS_ACTIVE = 'active';

    public function activeStaffForUser(User $user): ?PlatformStaff
    {
        $user = User::query()->whereKey($user->getKey())->first();
        if ($user === null) {
            return null;
        }

        if ($this->accountStatus($user) !== self::ACCOUNT_STATUS_ACTIVE) {
            return null;
        }

        $staff = PlatformStaff::query()
            ->where('user_id', $user->getKey())
            ->first();

        if ($staff === null || $staff->status !== self::STAFF_STATUS_ACTIVE) {
            return null;
        }

        return $staff;
    }

    public function roleForUser(User $user): ?PlatformRole
    {
        $staff = $this->activeStaffForUser($user);
        if ($staff === null) {
            return null;
        }

        return PlatformRole::tryFromStorage($staff->platform_role);
    }

    public function hasPermission(User $user, PlatformPermission $permission): bool
    {
        $role = $this->roleForUser($user);

        return $role !== null && $role->has($permission);
    }

    public function authorize(User $user, PlatformPermission $permission): void
    {
        if ($this->hasPermission($user, $permission)) {
            return;
        }

        abort($this->forbiddenResponse());
    }

    public function forbiddenResponse(): JsonResponse
    {
        return response()->json([
            'message' => 'Tidak dibenarkan.',
        ], 403);
    }

    private function accountStatus(User $user): string
    {
        $status = $user->getAttribute('account_status');

        return is_string($status) && $status !== ''
            ? $status
            : self::ACCOUNT_STATUS_ACTIVE;
    }
}
