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
     * @param  array<string, mixed>  $changes
     */
    public function recordStaffUpdated(User $actor, PlatformStaff $staff, array $changes): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($changes[$sensitiveKey]);
        }

        return $this->recordStaffMutation($actor, $staff, 'platform_staff.updated', [
            'platform_role' => $staff->platform_role,
            'changes' => $changes,
        ]);
    }

    /**
     * @param  list<string>  $granted
     * @param  list<string>  $revoked
     * @param  list<string>  $effectivePermissions
     */
    public function recordStaffPermissionsUpdated(
        User $actor,
        PlatformStaff $staff,
        array $granted,
        array $revoked,
        array $effectivePermissions,
    ): PlatformAuditEvent {
        return $this->recordStaffMutation($actor, $staff, 'platform_staff.permissions_updated', [
            'platform_role' => $staff->platform_role,
            'granted' => array_values($granted),
            'revoked' => array_values($revoked),
            'effective_count' => count($effectivePermissions),
            'has_custom_permissions' => $staff->getAttribute('permissions_override') !== null,
        ]);
    }

    public function recordUnauthorizedAttempt(
        User $actor,
        string $permission,
        ?string $method = null,
        ?string $path = null,
    ): PlatformAuditEvent {
        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_staff.unauthorized_attempt',
            'target_type' => 'permission',
            'target_id' => $this->normalizeTargetId($permission),
            'metadata' => array_filter([
                'permission' => $permission,
                'method' => $method,
                'path' => $path,
            ], static fn ($value): bool => $value !== null && $value !== ''),
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordProtectedSuperAdminAttempt(
        User $actor,
        string $operation,
        string $targetType,
        string $targetId,
        array $metadata = [],
    ): PlatformAuditEvent {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($targetId);
        if ($normalizedTargetId === null && $targetId !== '') {
            $metadata['target_id_ref'] = $targetId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'platform_staff.protected_super_admin_blocked',
            'target_type' => $targetType,
            'target_id' => $normalizedTargetId,
            'metadata' => array_merge($metadata, [
                'operation' => $operation,
            ]),
        ]);
    }

    public function recordCustomerUserCreated(User $actor, User $target, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return $this->recordCustomerMutation($actor, $target, 'customer.user.created', $metadata);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordCustomerUserDeleted(User $actor, string $targetUserId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'customer.user.deleted',
            'target_type' => 'user',
            'target_id' => $this->normalizeTargetId($targetUserId),
            'metadata' => $metadata,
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

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordTenantCreated(User $actor, string $tenantId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'tenant.created',
            'target_type' => 'tenant',
            'target_id' => $this->normalizeTargetId($tenantId),
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $changes
     */
    public function recordTenantUpdated(User $actor, string $tenantId, array $changes): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($changes[$sensitiveKey]);
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'tenant.updated',
            'target_type' => 'tenant',
            'target_id' => $this->normalizeTargetId($tenantId),
            'metadata' => ['changes' => $changes],
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordTenantDeleted(User $actor, string $tenantId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'tenant.deleted',
            'target_type' => 'tenant',
            'target_id' => $this->normalizeTargetId($tenantId),
            'metadata' => $metadata,
        ]);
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

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordPromotionCreated(User $actor, string $promotionId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($promotionId);
        if ($normalizedTargetId === null && $promotionId !== '') {
            $metadata['promotion_id'] = $promotionId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'promotion.created',
            'target_type' => 'promotion',
            'target_id' => $normalizedTargetId,
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordPromotionUpdated(User $actor, string $promotionId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($promotionId);
        if ($normalizedTargetId === null && $promotionId !== '') {
            $metadata['promotion_id'] = $promotionId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'promotion.updated',
            'target_type' => 'promotion',
            'target_id' => $normalizedTargetId,
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordPromotionDeleted(User $actor, string $promotionId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($promotionId);
        if ($normalizedTargetId === null && $promotionId !== '') {
            $metadata['promotion_id'] = $promotionId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'promotion.deleted',
            'target_type' => 'promotion',
            'target_id' => $normalizedTargetId,
            'metadata' => $metadata,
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

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordProjectPublished(User $actor, Project $project, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return $this->recordProjectMutation($actor, $project, 'project.published', $metadata);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordProjectUnpublished(User $actor, Project $project, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        return $this->recordProjectMutation($actor, $project, 'project.unpublished', $metadata);
    }

    /**
     * @param  array<string, mixed>  $extraMetadata
     */
    public function recordProjectDeleted(User $actor, Project $project, ?string $reason = null, array $extraMetadata = []): PlatformAuditEvent
    {
        $metadata = $extraMetadata;
        if ($reason !== null && trim($reason) !== '') {
            $metadata['reason'] = trim($reason);
        }

        return $this->recordProjectMutation($actor, $project, 'project.deleted', $metadata);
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
    public function recordTicketReplied(User $actor, string $ticketId, array $metadata = []): PlatformAuditEvent
    {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($ticketId);
        if ($normalizedTargetId === null && $ticketId !== '') {
            $metadata['ticket_id'] = $ticketId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'support_ticket.replied',
            'target_type' => 'support_ticket',
            'target_id' => $normalizedTargetId,
            'metadata' => $metadata,
        ]);
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function recordTicketStatusChanged(
        User $actor,
        string $ticketId,
        string $previous,
        string $new,
        array $metadata = [],
    ): PlatformAuditEvent {
        foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
            unset($metadata[$sensitiveKey]);
        }

        $normalizedTargetId = $this->normalizeTargetId($ticketId);
        if ($normalizedTargetId === null && $ticketId !== '') {
            $metadata['ticket_id'] = $ticketId;
        }

        return PlatformAuditEvent::query()->create([
            'actor_user_id' => $actor->getKey(),
            'action' => 'support_ticket.status_changed',
            'target_type' => 'support_ticket',
            'target_id' => $normalizedTargetId,
            'metadata' => array_merge($metadata, [
                'previous_status' => $previous,
                'new_status' => $new,
            ]),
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