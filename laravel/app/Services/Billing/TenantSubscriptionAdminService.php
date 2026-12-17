<?php
// pragma: allowlist secret

namespace App\Services\Billing;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Platform admin subscription adjustments â local entitlement rows only (no gateway refund/cancel APIs). // pragma: allowlist secret
 */
final class TenantSubscriptionAdminService // pragma: allowlist secret
{
    /**
     * @param  array{operation: string, reason?: ?string}  $input
     */
    public function adjust(User $actor, Tenant $tenant, array $input): Subscription
    {
        $operation = $input['operation'];
        if ($operation !== 'end_active') {
            throw ValidationException::withMessages([
                'operation' => 'Unsupported subscription adjust operation.',
            ]);
        }

        return DB::transaction(function () use ($tenant, $input): Subscription {
            $active = Subscription::query()
                ->where('tenant_id', $tenant->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if ($active === null) {
                throw ValidationException::withMessages([
                    'operation' => 'No active subscription for this tenant.',
                ]);
            }

            $now = now();
            $active->update([
                'status' => 'ended',
                'ends_at' => $now,
            ]);

            return $active->fresh() ?? $active;
        });
    }
}
