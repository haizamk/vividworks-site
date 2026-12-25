<?php
// pragma: allowlist secret

namespace App\Services\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Throwable;

class PlatformStaffService
{
    public function __construct(
        private PlatformAuditRecorder $auditRecorder,
        private PlatformStaffTokenService $tokenService,
        private PlatformAuthorizer $authorizer,
    ) {}

    /**
     * @param  array{q?: string, role?: string, status?: string, sort?: string}  $filters
     */
    public function paginateStaff(int $perPage = 25, array $filters = []): LengthAwarePaginator
    {
        $query = PlatformStaff::query()
            ->select('platform_staff.*')
            ->with('user:id,name,email');

        $search = isset($filters['q']) ? trim((string) $filters['q']) : '';
        if ($search !== '') {
            $like = '%'.mb_strtolower($search).'%';
            $query->whereHas('user', static function ($userQuery) use ($like): void {
                $userQuery
                    ->whereRaw('LOWER(name) LIKE ?', [$like])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$like]);
            });
        }

        $role = isset($filters['role']) ? trim((string) $filters['role']) : '';
        if ($role !== '' && PlatformRole::tryFromStorage($role) !== null) {
            $query->where('platform_staff.platform_role', $role);
        }

        $status = isset($filters['status']) ? trim((string) $filters['status']) : '';
        if (in_array($status, ['active', 'inactive'], true)) {
            $query->where('platform_staff.status', $status);
        }

        $sort = isset($filters['sort']) ? trim((string) $filters['sort']) : 'created_desc';
        switch ($sort) {
            case 'created_asc':
                $query->orderBy('platform_staff.created_at');
                break;
            case 'name_asc':
                $query->leftJoin('users as sort_users', 'sort_users.id', '=', 'platform_staff.user_id')
                    ->orderBy('sort_users.name')
                    ->orderBy('sort_users.email');
                break;
            case 'name_desc':
                $query->leftJoin('users as sort_users', 'sort_users.id', '=', 'platform_staff.user_id')
                    ->orderByDesc('sort_users.name')
                    ->orderByDesc('sort_users.email');
                break;
            case 'created_desc':
            default:
                $query->orderByDesc('platform_staff.created_at');
                break;
        }

        return $query->paginate($perPage);
    }

    /**
     * @return array{total: int, active: int, inactive: int, super_admins: int, custom_permissions: int}
     */
    public function summaryCounts(): array
    {
        $hasOverride = Schema::hasColumn('platform_staff', 'permissions_override');

        $customPermissions = $hasOverride
            ? PlatformStaff::query()
                ->where('platform_role', '!=', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
                ->whereNotNull('permissions_override')
                ->count()
            : 0;

        return [
            'total' => PlatformStaff::query()->count(),
            'active' => PlatformStaff::query()->where('status', 'active')->count(),
            'inactive' => PlatformStaff::query()->where('status', 'inactive')->count(),
            'super_admins' => PlatformStaff::query()
                ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
                ->count(),
            'custom_permissions' => $customPermissions,
        ];
    }

    /**
     * @param  list<string>  $userIds
     * @return array<string, string>
     */
    public function lastActivityMapForUserIds(array $userIds): array
    {
        $filtered = array_values(array_unique(array_filter($userIds, static fn ($id): bool => is_string($id) && $id !== '')));
        if ($filtered === []) {
            return [];
        }

        $rows = PlatformAuditEvent::query()
            ->selectRaw('actor_user_id, MAX(created_at) as last_at')
            ->whereIn('actor_user_id', $filtered)
            ->groupBy('actor_user_id')
            ->get();

        $map = [];
        foreach ($rows as $row) {
            $actorId = (string) $row->getAttribute('actor_user_id');
            $lastAt = $row->getAttribute('last_at');
            if ($actorId !== '' && $lastAt !== null) {
                $map[$actorId] = (string) $lastAt;
            }
        }

        return $map;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function recentActivityForStaff(PlatformStaff $staff, int $limit = 12): array
    {
        $events = PlatformAuditEvent::query()
            ->where(static function ($query) use ($staff): void {
                $query->where('actor_user_id', $staff->user_id)
                    ->orWhere(static function ($targetQuery) use ($staff): void {
                        $targetQuery->where('target_type', 'platform_staff')
                            ->where('target_id', $staff->getKey());
                    });
            })
            ->orderByDesc('created_at')
            ->limit($limit)
            ->get();

        return $events->map(static function (PlatformAuditEvent $event): array {
            $metadata = is_array($event->metadata) ? $event->metadata : [];
            foreach (['password', 'token', 'authorization', 'secret'] as $sensitiveKey) {
                unset($metadata[$sensitiveKey]);
            }

            return [
                'id' => $event->getKey(),
                'action' => $event->action,
                'target_type' => $event->target_type,
                'target_id' => $event->target_id,
                'actor_user_id' => $event->actor_user_id,
                'metadata' => $metadata,
                'created_at' => $event->created_at?->toIso8601String(),
            ];
        })->values()->all();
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

        if ($role === PlatformRole::SuperAdmin && ! $this->isActorActiveSuperAdmin($actor)) { // pragma: allowlist secret
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.create_super_admin',
                'user',
                (string) $targetUser->getKey(),
                ['attempted_role' => $role->value],
            );
        }

        return DB::transaction(function () use ($actor, $targetUser, $role): PlatformStaff {
            $staff = PlatformStaff::query()->create([
                'user_id' => $targetUser->getKey(),
                'platform_role' => $role->value,
                'status' => 'active',
                'created_by_user_id' => $actor->getKey(),
            ]);

            $this->auditRecorder->recordStaffCreated($actor, $staff);

            return $staff->fresh(['user:id,name,email']);
        });
    }

    /**
     * @param  array{name?: string, platform_role?: string, status?: string}  $input
     */
    public function updateStaff(User $actor, PlatformStaff $staff, array $input): PlatformStaff
    {
        if (isset($input['status']) && $input['status'] === 'inactive') {
            throw ValidationException::withMessages([
                'status' => ['Use the deactivate endpoint to inactivate staff.'],
            ]);
        }

        $staff = $staff->fresh(['user']);
        $previousRole = $staff->platform_role;
        $previousName = $staff->user?->name;
        $isTargetSuperAdminRole = $staff->platform_role === PlatformRole::SuperAdmin->value; // pragma: allowlist secret
        $isTargetDesignated = $this->isDesignatedSuperAdminUser($staff->user);
        $isProtectedTarget = $isTargetSuperAdminRole || $isTargetDesignated;

        if (! $this->isActorActiveSuperAdmin($actor) && $isProtectedTarget) {
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.update_protected',
                'platform_staff',
                (string) $staff->getKey(),
                ['previous_role' => $previousRole],
            );
        }

        $newName = null;
        if (array_key_exists('name', $input)) {
            $trimmed = trim((string) $input['name']);
            if ($trimmed === '') {
                throw ValidationException::withMessages([
                    'name' => ['Nama admin tidak boleh kosong.'],
                ]);
            }
            $newName = $trimmed;
        }

        $roleChanged = false;
        if (isset($input['platform_role'])) {
            $newRole = $this->parseRole($input['platform_role']);

            if (
                ! $this->isActorActiveSuperAdmin($actor)
                && ($isProtectedTarget || $newRole === PlatformRole::SuperAdmin) // pragma: allowlist secret
            ) {
                $this->rejectProtectedSuperAdminAttempt(
                    $actor,
                    'platform_staff.update_role',
                    'platform_staff',
                    (string) $staff->getKey(),
                    [
                        'previous_role' => $previousRole,
                        'attempted_role' => $newRole->value,
                    ],
                );
            }

            if ($isTargetDesignated && $newRole !== PlatformRole::SuperAdmin) { // pragma: allowlist secret
                $this->rejectProtectedSuperAdminAttempt(
                    $actor,
                    'platform_staff.demote_designated_super_admin',
                    'platform_staff',
                    (string) $staff->getKey(),
                    [
                        'previous_role' => $previousRole,
                        'attempted_role' => $newRole->value,
                    ],
                );
            }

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
                $this->rejectProtectedSuperAdminAttempt(
                    $actor,
                    'platform_staff.demote_super_admin',
                    'platform_staff',
                    (string) $staff->getKey(),
                    [
                        'previous_role' => $previousRole,
                        'attempted_role' => $newRole->value,
                    ],
                );
            }

            if ($isTargetSuperAdminRole && $newRole !== PlatformRole::SuperAdmin) { // pragma: allowlist secret
                $this->rejectProtectedSuperAdminAttempt(
                    $actor,
                    'platform_staff.demote_super_admin',
                    'platform_staff',
                    (string) $staff->getKey(),
                    [
                        'previous_role' => $previousRole,
                        'attempted_role' => $newRole->value,
                    ],
                );
            }

            if ($newRole->value !== $previousRole) {
                $staff->platform_role = $newRole->value;
                $roleChanged = true;
                if (Schema::hasColumn('platform_staff', 'permissions_override')) {
                    $staff->setAttribute('permissions_override', null);
                }
            }
        }

        if (isset($input['status']) && $input['status'] === 'active' && $staff->status !== 'active') {
            throw ValidationException::withMessages([
                'status' => ['Use the reactivate endpoint to activate staff.'],
            ]);
        }

        return DB::transaction(function () use ($actor, $staff, $previousRole, $previousName, $newName, $roleChanged): PlatformStaff {
            $changes = [];

            if ($newName !== null && $staff->user !== null && $newName !== $previousName) {
                $staff->user->name = $newName;
                $staff->user->save();
                $changes['name'] = [
                    'from' => $previousName,
                    'to' => $newName,
                ];
            }

            if ($staff->isDirty()) {
                $staff->save();
            }

            if ($roleChanged) {
                $this->auditRecorder->recordStaffRoleChanged($actor, $staff, $previousRole);
            }

            if ($changes !== []) {
                $this->auditRecorder->recordStaffUpdated($actor, $staff, $changes);
            }

            return $staff->fresh(['user:id,name,email']);
        });
    }

    /**
     * @param  list<string>|null  $desiredPermissions
     */
    public function updatePermissions(
        User $actor,
        PlatformStaff $staff,
        ?array $desiredPermissions,
        bool $resetToRoleDefaults = false,
    ): PlatformStaff {
        $staff = $staff->fresh(['user']);

        if ($this->authorizer->isProtectedSuperAdmin($staff, $staff->user)) {
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.modify_super_admin_permissions',
                'platform_staff',
                (string) $staff->getKey(),
                ['platform_role' => $staff->platform_role],
            );
        }

        $role = PlatformRole::tryFromStorage($staff->platform_role);
        if ($role === null) {
            throw ValidationException::withMessages([
                'platform_role' => ['Peranan admin tidak sah.'],
            ]);
        }

        $roleDefaultValues = array_map(
            static fn (PlatformPermission $permission): string => $permission->value,
            $role->permissions(),
        );

        if ($resetToRoleDefaults) {
            $desiredValues = $roleDefaultValues;
        } else {
            $desiredValues = [];
            foreach ($desiredPermissions ?? [] as $item) {
                if (! is_string($item)) {
                    throw ValidationException::withMessages([
                        'permissions' => ['Format kebenaran tidak sah.'],
                    ]);
                }
                $resolved = PlatformPermission::tryFromName(trim($item));
                if ($resolved === null) {
                    throw ValidationException::withMessages([
                        'permissions' => ["Kebenaran tidak dikenali: {$item}"],
                    ]);
                }
                $desiredValues[$resolved->value] = $resolved->value;
            }
            $desiredValues = array_values($desiredValues);
        }

        if (! $this->isActorActiveSuperAdmin($actor)) {
            $actorStaff = $this->authorizer->activeStaffForUser($actor);
            $actorEffective = $actorStaff !== null
                ? $this->authorizer->effectivePermissionValuesForStaff($actorStaff, $actor)
                : [];
            $restricted = [
                PlatformPermission::StaffManage->value,
                PlatformPermission::BillingCatalogLiveWrite->value,
            ];
            $unauthorizedGrants = array_values(array_diff($desiredValues, $roleDefaultValues, $actorEffective));
            $restrictedGrants = array_values(array_intersect(array_diff($desiredValues, $roleDefaultValues), $restricted));

            if ($unauthorizedGrants !== [] || $restrictedGrants !== []) {
                $this->rejectProtectedSuperAdminAttempt(
                    $actor,
                    'platform_staff.privilege_escalation_blocked',
                    'platform_staff',
                    (string) $staff->getKey(),
                    [
                        'attempted_permissions' => array_values(array_unique(array_merge($unauthorizedGrants, $restrictedGrants))),
                    ],
                );
            }
        }

        if (! Schema::hasColumn('platform_staff', 'permissions_override')) {
            abort(response()->json([
                'message' => 'Kolum kebenaran individu belum tersedia pada pangkalan data ini.',
            ], 503));
        }

        $beforeEffective = $this->authorizer->effectivePermissionValuesForStaff($staff, $staff->user);
        $grant = array_values(array_diff($desiredValues, $roleDefaultValues));
        $revoke = array_values(array_diff($roleDefaultValues, $desiredValues));
        $override = ($grant === [] && $revoke === [])
            ? null
            : [
                'grant' => $grant,
                'revoke' => $revoke,
            ];

        return DB::transaction(function () use ($actor, $staff, $override, $beforeEffective): PlatformStaff {
            $staff->setAttribute('permissions_override', $override);
            $staff->save();

            $afterEffective = $this->authorizer->effectivePermissionValuesForStaff($staff, $staff->user);
            $granted = array_values(array_diff($afterEffective, $beforeEffective));
            $revoked = array_values(array_diff($beforeEffective, $afterEffective));

            $this->auditRecorder->recordStaffPermissionsUpdated(
                $actor,
                $staff,
                $granted,
                $revoked,
                $afterEffective,
            );

            return $staff->fresh(['user:id,name,email']);
        });
    }

    public function attemptDeleteStaff(User $actor, PlatformStaff $staff): never
    {
        $staff = $staff->fresh(['user']);

        if ($this->authorizer->isProtectedSuperAdmin($staff, $staff->user)) {
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.delete_super_admin',
                'platform_staff',
                (string) $staff->getKey(),
                ['platform_role' => $staff->platform_role],
            );
        }

        abort(response()->json([
            'message' => 'Pemadaman kekal akaun admin tidak disokong melalui operasi biasa. Sila gunakan fungsi Nyahaktifkan.',
        ], 422));
    }

    public function deactivateStaff(User $actor, PlatformStaff $staff): PlatformStaff
    {
        $staff = $staff->fresh(['user']);
        $isTargetSuperAdminRole = $staff->platform_role === PlatformRole::SuperAdmin->value; // pragma: allowlist secret
        $isTargetDesignated = $this->isDesignatedSuperAdminUser($staff->user);

        if (! $this->isActorActiveSuperAdmin($actor) && ($isTargetSuperAdminRole || $isTargetDesignated)) {
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.deactivate_super_admin',
                'platform_staff',
                (string) $staff->getKey(),
                ['target_status' => $staff->status],
            );
        }

        if ($isTargetDesignated) {
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.deactivate_designated_super_admin',
                'platform_staff',
                (string) $staff->getKey(),
                ['target_status' => $staff->status],
            );
        }

        if ($staff->status === 'inactive') {
            return $staff;
        }

        if ($staff->platform_role === PlatformRole::SuperAdmin->value && $staff->status === 'active') { // pragma: allowlist secret
            $this->assertAnotherActiveSuperAdminWouldRemain($staff); // pragma: allowlist secret
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.deactivate_super_admin',
                'platform_staff',
                (string) $staff->getKey(),
                ['target_status' => $staff->status],
            );
        }

        if ($staff->platform_role === PlatformRole::SuperAdmin->value) { // pragma: allowlist secret
            $this->rejectProtectedSuperAdminAttempt(
                $actor,
                'platform_staff.deactivate_super_admin',
                'platform_staff',
                (string) $staff->getKey(),
                ['target_status' => $staff->status],
            );
        }

        return DB::transaction(function () use ($actor, $staff): PlatformStaff {
            $staff->status = 'inactive';
            $staff->deactivated_at = now();
            $staff->deactivated_by_user_id = $actor->getKey();
            $staff->save();

            $user = $staff->user;
            if ($user !== null) {
                $this->tokenService->revokeAllSanctumTokensForUser($user);
            }

            $this->auditRecorder->recordStaffDeactivated($actor, $staff);

            return $staff->fresh(['user:id,name,email']);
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

            return $staff->fresh(['user:id,name,email']);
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

    private function isDesignatedSuperAdminUser(?User $user): bool
    {
        if ($user === null) {
            return false;
        }

        return User::normalizeEmail((string) $user->email)
            === User::normalizeEmail(PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL);
    }

    private function isActorActiveSuperAdmin(User $actor): bool
    {
        return PlatformStaff::query()
            ->where('user_id', $actor->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->where('status', 'active')
            ->exists();
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function rejectProtectedSuperAdminAttempt(
        User $actor,
        string $operation,
        string $targetType,
        string $targetId,
        array $metadata = [],
    ): never {
        try {
            $this->auditRecorder->recordProtectedSuperAdminAttempt(
                $actor,
                $operation,
                $targetType,
                $targetId,
                $metadata,
            );
        } catch (Throwable) {
            // Audit failure must never allow a forbidden action against protected Super Admin.
        }

        abort(response()->json([
            'message' => 'Tindakan terhadap akaun Super Admin terlindung tidak dibenarkan.',
        ], 403));
    }
}
