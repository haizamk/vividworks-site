<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformRole;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Throwable;

class PlatformCustomerUserService
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
    ) {}

    public function updateProfile(User $actor, User $target, string $name): User
    {
        if ($this->isProtectedSuperAdminUser($target) && ! $this->isActorActiveSuperAdmin($actor)) {
            $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.update', $target);
        }

        return DB::transaction(function () use ($actor, $target, $name): User {
            $target->name = $name;
            $target->save();

            $this->auditRecorder->recordCustomerUserUpdated($actor, $target, ['name' => $name]);

            return $target->fresh();
        });
    }

    public function suspend(User $actor, User $target, ?string $reason = null): User
    {
        if ($this->isProtectedSuperAdminUser($target)) {
            $this->rejectProtectedSuperAdminAttempt($actor, 'customer.user.suspend', $target);
        }

        if ($actor->is($target)) {
            throw ValidationException::withMessages([
                'user' => ['Cannot suspend your own account through this endpoint.'],
            ]);
        }

        return DB::transaction(function () use ($actor, $target, $reason): User {
            $target->forceFill(['account_status' => 'suspended'])->save();
            $target->tokens()->delete();
            $this->auditRecorder->recordCustomerUserSuspended($actor, $target, $reason);

            return $target->fresh();
        });
    }

    public function unsuspend(User $actor, User $target, ?string $reason = null): User
    {
        return DB::transaction(function () use ($actor, $target, $reason): User {
            $target->forceFill(['account_status' => 'active'])->save();
            $this->auditRecorder->recordCustomerUserUnsuspended($actor, $target, $reason);

            return $target->fresh();
        });
    }

    private function isProtectedSuperAdminUser(User $target): bool
    {
        $designated = User::normalizeEmail(PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL);
        if (User::normalizeEmail((string) $target->email) === $designated) {
            return true;
        }

        return PlatformStaff::query()
            ->where('user_id', $target->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->exists();
    }

    private function isActorActiveSuperAdmin(User $actor): bool
    {
        return PlatformStaff::query()
            ->where('user_id', $actor->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->where('status', 'active')
            ->exists();
    }

    private function rejectProtectedSuperAdminAttempt(User $actor, string $operation, User $target): never
    {
        try {
            $this->auditRecorder->recordProtectedSuperAdminAttempt(
                $actor,
                $operation,
                'user',
                (string) $target->getKey(),
                ['reason_code' => 'protected_super_admin'],
            );
        } catch (Throwable) {
            // Audit failure must never allow a forbidden action against protected Super Admin.
        }

        abort(response()->json([
            'message' => 'Tindakan terhadap akaun Super Admin terlindung tidak dibenarkan.',
        ], 403));
    }
}