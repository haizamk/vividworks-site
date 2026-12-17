<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PlatformCustomerUserService
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
    ) {}

    public function updateProfile(User $actor, User $target, string $name): User
    {
        return DB::transaction(function () use ($actor, $target, $name): User {
            $target->name = $name;
            $target->save();

            $this->auditRecorder->recordCustomerUserUpdated($actor, $target, ['name' => $name]);

            return $target->fresh();
        });
    }

    public function suspend(User $actor, User $target, ?string $reason = null): User
    {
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
}