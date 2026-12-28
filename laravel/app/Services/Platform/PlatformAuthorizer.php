<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Schema;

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

    public function isProtectedSuperAdmin(PlatformStaff $staff, ?User $user = null): bool
    {
        if ($staff->platform_role === PlatformRole::SuperAdmin->value) { // pragma: allowlist secret
            return true;
        }

        $resolvedUser = $user ?? $staff->user;
        if ($resolvedUser === null && $staff->user_id !== null) {
            $resolvedUser = User::query()->select(['id', 'email'])->whereKey($staff->user_id)->first();
        }

        if ($resolvedUser === null) {
            return false;
        }

        return User::normalizeEmail((string) $resolvedUser->email)
            === User::normalizeEmail(PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL);
    }

    /**
     * @return list<PlatformPermission>
     */
    public function effectivePermissionsForStaff(PlatformStaff $staff, ?User $user = null): array
    {
        if ($this->isProtectedSuperAdmin($staff, $user)) {
            return PlatformPermission::cases();
        }

        $role = PlatformRole::tryFromStorage($staff->platform_role);
        if ($role === null) {
            return [];
        }

        /** @var array<string, PlatformPermission> $map */
        $map = [];
        foreach ($role->permissions() as $permission) {
            $map[$permission->value] = $permission;
        }

        if (Schema::hasColumn('platform_staff', 'permissions_override')) {
            $override = $staff->getAttribute('permissions_override');
            if (is_array($override)) {
                $grants = is_array($override['grant'] ?? null) ? $override['grant'] : [];
                $revokes = is_array($override['revoke'] ?? null) ? $override['revoke'] : [];

                foreach ($grants as $name) {
                    if (! is_string($name)) {
                        continue;
                    }
                    $resolved = PlatformPermission::tryFromName($name);
                    if ($resolved !== null) {
                        $map[$resolved->value] = $resolved;
                    }
                }

                foreach ($revokes as $name) {
                    if (! is_string($name)) {
                        continue;
                    }
                    unset($map[$name]);
                }
            }
        }

        $ordered = [];
        foreach (PlatformPermission::cases() as $permission) {
            if (isset($map[$permission->value])) {
                $ordered[] = $permission;
            }
        }

        return $ordered;
    }

    /**
     * @return list<string>
     */
    public function effectivePermissionValuesForStaff(PlatformStaff $staff, ?User $user = null): array
    {
        return array_map(
            static fn (PlatformPermission $permission): string => $permission->value,
            $this->effectivePermissionsForStaff($staff, $user),
        );
    }

    public function hasPermission(User $user, PlatformPermission $permission): bool
    {
        $staff = $this->activeStaffForUser($user);
        if ($staff === null) {
            return false;
        }

        return in_array($permission, $this->effectivePermissionsForStaff($staff, $user), true);
    }

    public function isSuperAdmin(User $user): bool
    {
        return $this->roleForUser($user) === PlatformRole::SuperAdmin;
    }

    public function authorizeSuperAdmin(User $user): void
    {
        if ($this->isSuperAdmin($user)) {
            return;
        }

        abort(response()->json([
            'message' => 'Hanya Super Admin dibenarkan memadam rekod secara kekal.',
        ], 403));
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
