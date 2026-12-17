<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformRole;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PlatformStaffService
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
        private PlatformStaffTokenService $tokenService,
    ) {}

    public function paginateStaff(int $perPage = 25): LengthAwarePaginator
    {
        return PlatformStaff::query()
            ->with('user:id,email')
            ->orderByDesc('created_at')
            ->paginate($perPage);
    }

    /**
     * @param  array{user_id?: string, email?: string, platform_role: string}  $input
     */
    public function createStaff(User $actor, array $input): PlatformStaff
    {
        $targetUser = $this->resolveExistingUser($input);
        $this->assertUserEligibleForStaffLink($targetUser);

        if (PlatformStaff::query()->where('user_id', $targetUser->getKey())->exists()) {
            throw ValidationException::withMessages([
                'user' => ['User already has platform staff.'],
            ]);
        }

        $role = $this->parseRole($input['platform_role']);

        return DB::transaction(function () use ($actor, $targetUser, $role): PlatformStaff {
            $staff = PlatformStaff::query()->create([
                'user_id' => $targetUser->getKey(),
                'platform_role' => $role->value,
                'status' => 'active',
                'created_by_user_id' => $actor->getKey(),
            ]);

            $this->auditRecorder->recordStaffCreated($actor, $staff);

            return $staff->fresh(['user:id,email']);
        });
    }

    /**
     * @param  array{platform_role?: string, status?: string}  $input
     */
    public function updateStaff(User $actor, PlatformStaff $staff, array $input): PlatformStaff
    {
        if (isset($input['status']) && $input['status'] === 'inactive') {
            throw ValidationException::withMessages([
                'status' => ['Use the deactivate endpoint to inactivate staff.'],
            ]);
        }

        $staff = $staff->fresh();
        $previousRole = $staff->platform_role;

        if (isset($input['platform_role'])) {
            $newRole = $this->parseRole($input['platform_role']);

            if ($staff->user_id === $actor->getKey() && $newRole !== PlatformRole::tryFromStorage($previousRole)) {
                throw ValidationException::withMessages([
                    'platform_role' => ['Cannot change your own platform role.'],
                ]);
            }

            if ($staff->platform_role === PlatformRole::SuperAdmin->value // pragma: allowlist secret
                && $staff->status === 'active'
                && $newRole !== PlatformRole::SuperAdmin // pragma: allowlist secret
            ) {
                $this->assertAnotherActiveSuperAdminWouldRemain($staff); // pragma: allowlist secret
            }

            $staff->platform_role = $newRole->value;
        }

        if (isset($input['status']) && $input['status'] === 'active' && $staff->status !== 'active') {
            throw ValidationException::withMessages([
                'status' => ['Use the reactivate endpoint to activate staff.'],
            ]);
        }

        return DB::transaction(function () use ($actor, $staff, $previousRole): PlatformStaff {
            $staff->save();

            if ($staff->wasChanged('platform_role')) {
                $this->auditRecorder->recordStaffRoleChanged($actor, $staff, $previousRole);
            }

            return $staff->fresh(['user:id,email']);
        });
    }

    public function deactivateStaff(User $actor, PlatformStaff $staff): PlatformStaff
    {
        $staff = $staff->fresh();

        if ($staff->status === 'inactive') {
            return $staff;
        }

        if ($staff->platform_role === PlatformRole::SuperAdmin->value && $staff->status === 'active') { // pragma: allowlist secret
            $this->assertAnotherActiveSuperAdminWouldRemain($staff); // pragma: allowlist secret
        }

        return DB::transaction(function () use ($actor, $staff): PlatformStaff {
            $staff->status = 'inactive';
            $staff->deactivated_at = now();
            $staff->deactivated_by_user_id = $actor->getKey();
            $staff->save();

            $user = $staff->user;
            if ($user !== null) {
                $this->tokenService->revokeAllPlatformTokensForUser($user);
            }

            $this->auditRecorder->recordStaffDeactivated($actor, $staff);

            return $staff->fresh(['user:id,email']);
        });
    }

    public function reactivateStaff(User $actor, PlatformStaff $staff): PlatformStaff
    {
        $staff = $staff->fresh();
        $user = $staff->user;

        if ($user === null) {
            throw ValidationException::withMessages([
                'staff' => ['Linked user not found.'],
            ]);
        }

        $this->assertUserEligibleForStaffLink($user);

        return DB::transaction(function () use ($actor, $staff): PlatformStaff {
            $staff->status = 'active';
            $staff->deactivated_at = null;
            $staff->deactivated_by_user_id = null;
            $staff->save();

            $this->auditRecorder->recordStaffReactivated($actor, $staff);

            return $staff->fresh(['user:id,email']);
        });
    }

    /**
     * @param  array{user_id?: string, email?: string}  $input
     */
    private function resolveExistingUser(array $input): User
    {
        if (! empty($input['user_id'])) {
            $user = User::query()->whereKey($input['user_id'])->first();
            if ($user === null) {
                throw ValidationException::withMessages(['user_id' => ['User not found.']]);
            }

            return $user;
        }

        if (! empty($input['email'])) {
            $user = User::findByEmail((string) $input['email']);
            if ($user === null) {
                throw ValidationException::withMessages(['email' => ['User not found.']]);
            }

            return $user;
        }

        throw ValidationException::withMessages([
            'user' => ['user_id or email is required.'],
        ]);
    }

    private function assertUserEligibleForStaffLink(User $user): void
    {
        if ($user->email_verified_at === null) {
            throw ValidationException::withMessages(['user' => ['User email is not verified.']]);
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';
        if ($accountStatus !== 'active') {
            throw ValidationException::withMessages(['user' => ['User account is not active.']]);
        }
    }

    private function parseRole(string $role): PlatformRole
    {
        $parsed = PlatformRole::tryFromStorage($role);
        if ($parsed === null) {
            throw ValidationException::withMessages([
                'platform_role' => ['Invalid platform role.'],
            ]);
        }

        return $parsed;
    }

    private function assertAnotherActiveSuperAdminWouldRemain(PlatformStaff $staffBeingChanged): void // pragma: allowlist secret
    {
        $remaining = PlatformStaff::query()
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->where('status', 'active')
            ->whereKeyNot($staffBeingChanged->getKey())
            ->exists();

        if (! $remaining) {
            throw ValidationException::withMessages([
                'staff' => ['Cannot remove or deactivate the last active SUPER_ADMIN.'], // pragma: allowlist secret
            ]);
        }
    }
}
