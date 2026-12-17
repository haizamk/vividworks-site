<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PlatformTenantAdminService // pragma: allowlist secret
{
    private const ALLOWED_STATUSES = ['active', 'suspended', 'closed'];

    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
    ) {}

    public function updateStatus(User $actor, Tenant $tenant, string $status, ?string $reason = null): Tenant
    {
        if (! in_array($status, self::ALLOWED_STATUSES, true)) {
            throw ValidationException::withMessages([
                'status' => ['Invalid tenant status.'],
            ]);
        }

        $previous = $tenant->status;

        return DB::transaction(function () use ($actor, $tenant, $status, $previous, $reason): Tenant {
            $tenant->status = $status;
            $tenant->save();

            $this->auditRecorder->recordTenantStatusChanged(
                $actor,
                $tenant->getKey(),
                $previous,
                $status,
                $reason,
            );

            return $tenant->fresh();
        });
    }
}
