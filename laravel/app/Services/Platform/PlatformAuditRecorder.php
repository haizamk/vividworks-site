<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Append-only platform audit writes (create via Eloquent only).
 */
class PlatformAuditRecorder
{
    public function recordStaffLoginSucceeded(
        User $actor,
        PlatformStaff $staff,
        ?string $deviceName = null,
        ?string $expiresAt = null,
        ?Request $request = null,
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_auth.login_succeeded',
            'target_type' => 'platform_staff',
            'target_id' => $staff->getKey(),
            'request_id' => $this->resolveRequestId($request),
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'metadata' => array_filter([
                'platform_role' => $staff->platform_role,
                'device_name' => $deviceName,
                'expires_at' => $expiresAt,
            ], static fn ($value): bool => $value !== null && $value !== ''),
        ]);
    }

    public function recordStaffLoginFailed(
        User $actor,
        string $reason,
        ?Request $request = null,
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_auth.login_failed',
            'target_type' => 'user',
            'target_id' => $actor->getKey(),
            'request_id' => $this->resolveRequestId($request),
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'metadata' => [
                'reason' => $reason,
            ],
        ]);
    }

    public function recordStaffLogout(
        User $actor,
        ?PlatformStaff $staff = null,
        ?string $deviceName = null,
        ?Request $request = null,
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_auth.logout',
            'target_type' => 'platform_staff',
            'target_id' => $staff?->getKey(),
            'request_id' => $this->resolveRequestId($request),
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'metadata' => array_filter([
                'platform_role' => $staff?->platform_role,
                'device_name' => $deviceName,
            ], static fn ($value): bool => $value !== null && $value !== ''),
        ]);
    }

    private function resolveRequestId(?Request $request): ?string
    {
        if ($request === null) {
            return null;
        }

        $header = $request->header('X-Request-Id');
        if (! is_string($header) || trim($header) === '') {
            return null;
        }

        return substr(trim($header), 0, 64);
    }

    public function recordBootstrapStaffCreated(User $actor, PlatformStaff $staff): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_staff.created',
            'target_type' => 'platform_staff',
            'target_id' => $staff->getKey(),
            'metadata' => [
                'bootstrap' => true,
                'platform_role' => $staff->platform_role,
                'staff_status' => $staff->status,
            ],
        ]);
    }

    public function recordStaffCreated(User $actor, PlatformStaff $staff): PlatformAuditEvent
    {
        return $this->recordStaffMutation($actor, $staff, 'platform_staff.created', [
            'platform_role' => $staff->platform_role,
            'staff_status' => $staff->status,
        ]);
    }

    public function recordStaffRoleChanged(User $actor, PlatformStaff $staff, string $previousRole): PlatformAuditEvent
    {
        return $this->recordStaffMutation($actor, $staff, 'platform_staff.role_changed', [
            'previous_role' => $previousRole,
            'platform_role' => $staff->platform_role,
        ]);
    }

    public function recordStaffDeactivated(User $actor, PlatformStaff $staff): PlatformAuditEvent
    {
        return $this->recordStaffMutation($actor, $staff, 'platform_staff.deactivated', [
            'platform_role' => $staff->platform_role,
        ]);
    }

    public function recordStaffReactivated(User $actor, PlatformStaff $staff): PlatformAuditEvent
    {
        return $this->recordStaffMutation($actor, $staff, 'platform_staff.reactivated', [
            'platform_role' => $staff->platform_role,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordCustomerUserUpdated(User $actor, User $target, array $changes): PlatformAuditEvent
    {
        return $this->recordCustomerMutation($actor, $target, 'customer.user.updated', [
            'changes' => $changes,
        ]);
    }

    public function recordCustomerUserSuspended(User $actor, User $target, ?string $reason = null): PlatformAuditEvent
    {
        return $this->recordCustomerMutation($actor, $target, 'customer.user.suspended', array_filter([
            'reason' => $reason,
        ]));
    }

    public function recordCustomerUserUnsuspended(User $actor, User $target, ?string $reason = null): PlatformAuditEvent
    {
        return $this->recordCustomerMutation($actor, $target, 'customer.user.unsuspended', array_filter([
            'reason' => $reason,
        ]));
    }

    public function recordTenantStatusChanged(User $actor, string $tenantId, string $previous, string $new, ?string $reason = null): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'tenant.status_changed',
            'target_type' => 'tenant',
            'target_id' => $this->normalizeTargetId($tenantId),
            'metadata' => array_filter([
                'previous_status' => $previous,
                'new_status' => $new,
                'reason' => $reason,
            ]),
        ]);
    }

    public function recordSupportCustomerViewed(User $actor, User $target): PlatformAuditEvent
    {
        return $this->recordSupportView($actor, 'support.customer.viewed', 'user', $target->getKey());
    }

    public function recordSupportTenantViewed(User $actor, string $tenantId): PlatformAuditEvent
    {
        return $this->recordSupportView($actor, 'support.tenant.viewed', 'tenant', $tenantId);
    }

    public function recordSupportProjectViewed(
        User $actor,
        string $projectId,
        ?string $projectBusinessId = null,
        ?string $tenantId = null,
    ): PlatformAuditEvent {
        $normalizedTargetId = $this->normalizeTargetId($projectId);
        $metadata = array_filter([
            'project_id' => $projectBusinessId ?? ($normalizedTargetId === null ? $projectId : null),
            'tenant_id' => $tenantId,
        ], static fn ($value): bool => $value !== null && $value !== '');

        return $this->recordSupportView($actor, 'support.project.viewed', 'project', $projectId, $metadata);
    }

    public function recordProjectCreated(User $actor, Project $project): PlatformAuditEvent
    {
        return $this->recordProjectMutation($actor, $project, 'project.created', []);
    }

    public function recordProjectUpdated(User $actor, Project $project, array $changes): PlatformAuditEvent
    {
        return $this->recordProjectMutation($actor, $project, 'project.updated', ['changes' => $changes]);
    }

    public function recordProjectDeleted(User $actor, Project $project): PlatformAuditEvent
    {
        return $this->recordProjectMutation($actor, $project, 'project.deleted', []);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordBillingSubscriptionAdjusted(User $actor, string $tenantId, array $metadata): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'billing.subscription_adjusted',
            'target_type' => 'tenant',
            'target_id' => $this->normalizeTargetId($tenantId),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordBillingWebhookReplayed(User $actor, string $eventId, array $metadata): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'billing.webhook_replayed',
            'target_type' => 'billing_webhook_event',
            'target_id' => $this->normalizeTargetId($eventId),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordBillingSandboxCatalogUpdated(User $actor, array $metadata): PlatformAuditEvent
    {
        $catalogRowId = $metadata['catalog_row_id'] ?? null;

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'billing.sandbox_catalog_updated',
            'target_type' => 'billing_catalog',
            'target_id' => $this->normalizeTargetId(is_scalar($catalogRowId) ? (string) $catalogRowId : null),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordBillingLiveCatalogUpdated(User $actor, array $metadata): PlatformAuditEvent
    {
        $catalogRowId = $metadata['catalog_row_id'] ?? null;

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'billing.live_catalog_updated',
            'target_type' => 'billing_catalog',
            'target_id' => $this->normalizeTargetId(is_scalar($catalogRowId) ? (string) $catalogRowId : null),
            'metadata' => $metadata,
        ]);
    }

    public function recordInquiryViewed(User $actor, string $inquiryId, ?string $plan = null): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'inquiry.viewed',
            'target_type' => 'inquiry',
            'target_id' => $this->normalizeTargetId($inquiryId),
            'metadata' => array_filter([
                'inquiry_id' => $inquiryId,
                'plan' => $plan,
            ], static fn ($value): bool => $value !== null && $value !== ''),
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordInquiryExported(User $actor, array $metadata): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'inquiry.exported',
            'target_type' => 'inquiry_export',
            'target_id' => null,
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function recordCustomerMutation(User $actor, User $target, string $action, array $metadata): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => $action,
            'target_type' => 'user',
            'target_id' => $target->getKey(),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function recordSupportView(
        User $actor,
        string $action,
        string $targetType,
        string $targetId,
        array $metadata = [],
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $this->normalizeTargetId($targetId),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function recordProjectMutation(User $actor, Project $project, string $action, array $metadata): PlatformAuditEvent
    {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => $action,
            'target_type' => 'project',
            'target_id' => $this->normalizeTargetId((string) $project->getKey()),
            'metadata' => array_merge($metadata, [
                'project_id' => $project->project_id,
                'tenant_id' => $project->tenant_id,
            ]),
        ]);
    }

    private function normalizeTargetId(?string $value): ?string
    {
        if ($value === null || $value === '' || ! Str::isUuid($value)) {
            return null;
        }

        return $value;
    }

    private function recordStaffMutation(
        User $actor,
        PlatformStaff $staff,
        string $action,
        array $metadata,
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => $action,
            'target_type' => 'platform_staff',
            'target_id' => $staff->getKey(),
            'metadata' => $metadata,
        ]);
    }
}