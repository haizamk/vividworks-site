<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\Subscription;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformCustomerUserService;
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rules\Password;

class PlatformAdminUsersController extends Controller // pragma: allowlist secret
{
    public function index(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $query = User::query()->withCount('tenantMemberships');

        if ($request->filled('q')) {
            $term = '%'.strtolower(trim((string) $request->query('q'))).'%';
            $query->where(function ($sub) use ($term): void {
                $sub->whereRaw('LOWER(email) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(name) LIKE ?', [$term]);
            });
        }
        if ($request->filled('email')) {
            $query->whereRaw('LOWER(email) LIKE ?', ['%'.strtolower(trim((string) $request->query('email'))).'%']);
        }
        if ($request->filled('user_id')) {
            $query->whereKey($request->query('user_id'));
        }
        if ($request->filled('account_status')) {
            $query->where('account_status', $request->query('account_status'));
        }
        if ($request->filled('email_verified')) {
            $verifiedFilter = strtolower((string) $request->query('email_verified'));
            if ($verifiedFilter === 'verified') {
                $query->whereNotNull('email_verified_at');
            } elseif ($verifiedFilter === 'unverified') {
                $query->whereNull('email_verified_at');
            }
        }
        if ($request->filled('from')) {
            $fromDate = $this->parseDateFilter((string) $request->query('from'));
            if ($fromDate !== null) {
                $query->where('created_at', '>=', $fromDate->startOfDay());
            }
        }
        if ($request->filled('to')) {
            $toDate = $this->parseDateFilter((string) $request->query('to'));
            if ($toDate !== null) {
                $query->where('created_at', '<=', $toDate->endOfDay());
            }
        }

        $sortKey = (string) $request->query('sort', 'created_at');
        $allowedSorts = ['created_at', 'name', 'account_status'];
        if (! in_array($sortKey, $allowedSorts, true)) {
            $sortKey = 'created_at';
        }
        $sortDir = strtolower((string) $request->query('dir', 'desc')) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortKey, $sortDir);
        if ($sortKey !== 'created_at') {
            $query->orderByDesc('created_at');
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items());
        $userIds = $items->map(static fn (User $u): string => (string) $u->getKey())->all();
        $canViewProjects = $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView);

        $membershipsByUser = collect();
        $tenantIds = [];
        if ($userIds !== [] && Schema::hasTable('tenant_memberships')) {
            $memberships = TenantMembership::query()
                ->whereIn('user_id', $userIds)
                ->orderByRaw("CASE WHEN LOWER(role) = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->get(['user_id', 'tenant_id', 'role']);
            $membershipsByUser = $memberships->groupBy('user_id');
            $tenantIds = $memberships->pluck('tenant_id')->unique()->values()->all();
        }

        $activeSubByTenant = [];
        if ($tenantIds !== [] && Schema::hasTable('subscriptions')) {
            $subs = Subscription::query()
                ->whereIn('tenant_id', $tenantIds)
                ->where('status', 'active')
                ->orderByDesc('starts_at')
                ->get(['id', 'tenant_id', 'plan_code', 'status', 'payment_provider', 'starts_at', 'ends_at']);
            foreach ($subs as $sub) {
                $tId = (string) $sub->tenant_id;
                if (! array_key_exists($tId, $activeSubByTenant)) {
                    $activeSubByTenant[$tId] = $sub;
                }
            }
        }

        $projectsByTenant = collect();
        $publishedMap = [];
        if ($canViewProjects && $tenantIds !== [] && Schema::hasTable('projects')) {
            $projects = Project::query()
                ->whereIn('tenant_id', $tenantIds)
                ->get(['tenant_id', 'project_id']);
            $projectsByTenant = $projects->groupBy('tenant_id');
            $projectIds = $projects->pluck('project_id')->unique()->values()->all();
            if ($projectIds !== [] && Schema::hasTable('site_publications')) {
                $publishedIds = SitePublication::query()
                    ->whereIn('project_id', $projectIds)
                    ->whereNotNull('active_release_id')
                    ->pluck('project_id')
                    ->all();
                $publishedMap = array_fill_keys($publishedIds, true);
            }
        }

        $superAdminUserIds = [];
        if ($userIds !== [] && Schema::hasTable('platform_staff')) {
            $superAdminIds = PlatformStaff::query()
                ->whereIn('user_id', $userIds)
                ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
                ->pluck('user_id')
                ->all();
            $superAdminUserIds = array_fill_keys($superAdminIds, true);
        }

        $lastActivityByUser = [];
        if ($userIds !== [] && Schema::hasTable('platform_audit_events')) {
            $activityRows = PlatformAuditEvent::query()
                ->selectRaw('target_id, MAX(created_at) as last_activity_at')
                ->where('target_type', 'user')
                ->whereIn('target_id', $userIds)
                ->groupBy('target_id')
                ->get();
            foreach ($activityRows as $row) {
                if ($row->last_activity_at !== null) {
                    $lastActivityByUser[(string) $row->target_id] = Carbon::parse($row->last_activity_at)->toIso8601String();
                }
            }
        }

        $designatedEmail = User::normalizeEmail(PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL);

        $data = $items->map(function (User $user) use (
            $canViewProjects,
            $membershipsByUser,
            $activeSubByTenant,
            $projectsByTenant,
            $publishedMap,
            $superAdminUserIds,
            $lastActivityByUser,
            $designatedEmail,
        ): array {
            $userId = (string) $user->getKey();
            $businessAccountsCount = (int) $user->tenant_memberships_count;
            $websitesCount = null;
            $publishedCount = null;
            $draftCount = null;

            $userMemberships = $membershipsByUser->get($userId, collect());
            $primaryTenantId = null;
            $activePlanCode = null;
            foreach ($userMemberships as $m) {
                $tId = (string) $m->tenant_id;
                if ($primaryTenantId === null) {
                    $primaryTenantId = $tId;
                }
                if ($activePlanCode === null && isset($activeSubByTenant[$tId])) {
                    $activePlanCode = (string) $activeSubByTenant[$tId]->plan_code;
                    $primaryTenantId = $tId;
                }
            }

            if ($canViewProjects) {
                $userTenantIds = $userMemberships->pluck('tenant_id')->unique();
                $seenProjects = [];
                $pub = 0;
                foreach ($userTenantIds as $tId) {
                    foreach ($projectsByTenant->get($tId, collect()) as $proj) {
                        if (isset($seenProjects[$proj->project_id])) {
                            continue;
                        }
                        $seenProjects[$proj->project_id] = true;
                        if (isset($publishedMap[$proj->project_id])) {
                            $pub++;
                        }
                    }
                }
                $websitesCount = count($seenProjects);
                $publishedCount = $pub;
                $draftCount = max(0, $websitesCount - $pub);
            }

            $isProtected = isset($superAdminUserIds[$userId])
                || User::normalizeEmail((string) $user->email) === $designatedEmail;

            return array_merge($this->userPayload($user, $businessAccountsCount), [
                'business_accounts_count' => $businessAccountsCount,
                'primary_tenant_id' => $primaryTenantId,
                'active_plan_code' => $activePlanCode,
                'websites_count' => $websitesCount,
                'published_websites_count' => $publishedCount,
                'draft_websites_count' => $draftCount,
                'last_activity_at' => $lastActivityByUser[$userId] ?? null,
                'is_protected_super_admin' => $isProtected,
            ]);
        });

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function store(Request $request, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255'],
            'password' => ['required', 'string', Password::defaults()],
            'mark_email_verified' => ['sometimes', 'boolean'],
            'send_verification_email' => ['sometimes', 'boolean'],
        ]);

        $created = $service->createCustomer($request->user(), $validated);

        return response()->json([
            'data' => array_merge($this->userPayload($created, 0), [
                'business_accounts_count' => 0,
                'websites_count' => $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView) ? 0 : null,
                'published_websites_count' => $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView) ? 0 : null,
                'draft_websites_count' => $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView) ? 0 : null,
                'last_activity_at' => null,
                'is_protected_super_admin' => $service->isProtectedSuperAdminUser($created),
            ]),
        ], 201);
    }

    public function show(
        Request $request,
        string $userId,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        PlatformCustomerUserService $service,
    ): JsonResponse {
        $user = User::query()->whereKey($userId)->firstOrFail();
        $this->maybeRecordSupportCustomerView($request, $audit, $authorizer, $user);

        $canManage = $authorizer->hasPermission($request->user(), PlatformPermission::UsersManage);
        $canManageSubscriptions = $authorizer->hasPermission($request->user(), PlatformPermission::SubscriptionsManage);
        $canViewTenants = $authorizer->hasPermission($request->user(), PlatformPermission::TenantsView);
        $canViewProjects = $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView);

        $rawMemberships = TenantMembership::query()
            ->with('tenant:id,name,status')
            ->where('user_id', $user->id)
            ->orderByDesc('joined_at')
            ->get();

        $tenantIds = $rawMemberships->pluck('tenant_id')->unique()->values()->all();
        $activeSubByTenant = [];
        if ($tenantIds !== [] && Schema::hasTable('subscriptions')) {
            $subs = Subscription::query()
                ->whereIn('tenant_id', $tenantIds)
                ->where('status', 'active')
                ->orderByDesc('starts_at')
                ->get(['id', 'tenant_id', 'plan_code', 'status', 'payment_provider', 'starts_at', 'ends_at']);
            foreach ($subs as $sub) {
                $tId = (string) $sub->tenant_id;
                if (! array_key_exists($tId, $activeSubByTenant)) {
                    $activeSubByTenant[$tId] = [
                        'id' => $sub->id,
                        'plan_code' => $sub->plan_code,
                        'status' => $sub->status,
                        'payment_provider' => $sub->payment_provider,
                        'starts_at' => $sub->starts_at?->toIso8601String(),
                        'ends_at' => $sub->ends_at?->toIso8601String(),
                    ];
                }
            }
        }
        $tenantNameMap = [];
        foreach ($rawMemberships as $membership) {
            $tenantNameMap[$membership->tenant_id] = $membership->tenant?->name;
        }

        $websitesByTenantCount = [];
        $websites = null;
        if ($canViewProjects && $tenantIds !== [] && Schema::hasTable('projects')) {
            $projects = Project::query()
                ->whereIn('tenant_id', $tenantIds)
                ->orderByDesc('created_at')
                ->get();

            $projectIds = $projects->pluck('project_id')->unique()->values()->all();
            $publicationsByProject = [];
            if ($projectIds !== [] && Schema::hasTable('site_publications')) {
                $pubs = SitePublication::query()
                    ->whereIn('project_id', $projectIds)
                    ->get();
                foreach ($pubs as $pub) {
                    $publicationsByProject[$pub->project_id] = $pub;
                }
            }

            $latestGenStatus = [];
            if ($projectIds !== [] && Schema::hasTable('generations')) {
                $gens = Generation::query()
                    ->select(['project_id', 'status', 'created_at'])
                    ->whereIn('project_id', $projectIds)
                    ->orderByDesc('created_at')
                    ->get();
                foreach ($gens as $gen) {
                    if (! array_key_exists($gen->project_id, $latestGenStatus)) {
                        $latestGenStatus[$gen->project_id] = (string) $gen->status;
                    }
                }
            }

            $websites = $projects->map(function (Project $project) use ($tenantNameMap, $publicationsByProject, $latestGenStatus, &$websitesByTenantCount): array {
                $websitesByTenantCount[$project->tenant_id] = ($websitesByTenantCount[$project->tenant_id] ?? 0) + 1;
                /** @var SitePublication|null $pub */
                $pub = $publicationsByProject[$project->project_id] ?? null;
                $isPublished = $pub !== null && $pub->active_release_id !== null;

                return [
                    'project_id' => $project->project_id,
                    'public_id' => $project->public_id,
                    'display_name' => $project->display_name,
                    'tenant_id' => $project->tenant_id,
                    'tenant_name' => $tenantNameMap[$project->tenant_id] ?? null,
                    'publication_status' => $isPublished ? 'published' : 'draft',
                    'public_url' => $isPublished ? $pub->publicBaseUrl() : null,
                    'latest_generation_status' => $latestGenStatus[$project->project_id] ?? null,
                    'created_at' => $project->created_at?->toIso8601String(),
                    'updated_at' => $project->updated_at?->toIso8601String(),
                ];
            })->values()->all();
        } elseif ($canViewProjects) {
            $websites = [];
        }

        $memberships = $rawMemberships->map(fn (TenantMembership $m) => [
            'membership_id' => $m->id,
            'tenant_id' => $m->tenant_id,
            'tenant_name' => $m->tenant?->name,
            'tenant_status' => $m->tenant?->status,
            'role' => $m->role,
            'joined_at' => $m->joined_at?->toIso8601String(),
            'websites_count' => $canViewProjects ? ($websitesByTenantCount[$m->tenant_id] ?? 0) : null,
            'active_plan_code' => $activeSubByTenant[$m->tenant_id]['plan_code'] ?? null,
            'active_subscription' => $activeSubByTenant[$m->tenant_id] ?? null,
        ]);

        $recentActivity = [];
        if (Schema::hasTable('platform_audit_events')) {
            $recentActivity = PlatformAuditEvent::query()
                ->with('actor:id,name,email')
                ->where(function ($sub) use ($user, $tenantIds): void {
                    $sub->where(function ($uQuery) use ($user): void {
                        $uQuery->where('target_type', 'user')
                            ->where('target_id', $user->id);
                    });
                    if ($tenantIds !== []) {
                        $sub->orWhere(function ($tQuery) use ($tenantIds): void {
                            $tQuery->where('target_type', 'tenant')
                                ->whereIn('target_id', $tenantIds)
                                ->where('action', 'billing.subscription_adjusted');
                        });
                    }
                })
                ->orderByDesc('created_at')
                ->limit(15)
                ->get()
                ->map(static function (PlatformAuditEvent $event): array {
                    $meta = is_array($event->metadata) ? $event->metadata : [];

                    return [
                        'id' => $event->getKey(),
                        'action' => $event->action,
                        'actor_name' => $event->actor?->name,
                        'actor_email' => $event->actor?->email,
                        'reason' => isset($meta['reason']) && is_string($meta['reason']) ? $meta['reason'] : null,
                        'created_at' => $event->created_at?->toIso8601String(),
                    ];
                })
                ->values()
                ->all();
        }

        $isProtected = $service->isProtectedSuperAdminUser($user);
        $actorIsActiveSuperAdmin = PlatformStaff::query()
            ->where('user_id', $request->user()->getKey())
            ->where('platform_role', PlatformRole::SuperAdmin->value) // pragma: allowlist secret
            ->where('status', 'active')
            ->exists();

        return response()->json([
            'data' => array_merge($this->userPayload($user, $memberships->count()), [
                'business_accounts_count' => $memberships->count(),
                'tenant_memberships' => $memberships,
                'websites' => $websites,
                'recent_activity' => $recentActivity,
                'is_protected_super_admin' => $isProtected,
                'can_edit_profile' => $canManage && (! $isProtected || $actorIsActiveSuperAdmin),
                'deletion_eligibility' => $service->deletionEligibility($user, $request->user()),
                'permissions' => [
                    'can_manage' => $canManage,
                    'can_manage_subscriptions' => $canManageSubscriptions,
                    'can_delete' => $authorizer->isSuperAdmin($request->user()),
                    'can_view_tenants' => $canViewTenants,
                    'can_view_projects' => $canViewProjects,
                ],
            ]),
        ]);
    }

    public function update(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $updated = $service->updateProfile($request->user(), $user, $validated['name']);

        return response()->json(['data' => $this->userPayload($updated, $updated->tenantMemberships()->count())]);
    }

    public function suspend(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $reason = $request->validate(['reason' => ['sometimes', 'nullable', 'string', 'max:500']])['reason'] ?? null;
        $updated = $service->suspend($request->user(), $user, $reason);

        return response()->json(['data' => $this->userPayload($updated, $updated->tenantMemberships()->count())]);
    }

    public function unsuspend(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $reason = $request->validate(['reason' => ['sometimes', 'nullable', 'string', 'max:500']])['reason'] ?? null;
        $updated = $service->unsuspend($request->user(), $user, $reason);

        return response()->json(['data' => $this->userPayload($updated, $updated->tenantMemberships()->count())]);
    }

    public function destroy(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $validated = $request->validate([
            'force' => ['sometimes', 'boolean'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $service->deleteCustomer(
            $request->user(),
            $user,
            $validated['reason'] ?? null,
            (bool) ($validated['force'] ?? false),
        );

        return response()->json([
            'message' => 'Akaun pelanggan telah dipadam secara kekal.',
            'deleted_user_id' => $userId,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function userPayload(User $user, int $tenantCount): array
    {
        return [
            'id' => $user->getKey(),
            'email' => $user->email,
            'name' => $user->name,
            'account_status' => $user->getAttribute('account_status') ?? 'active',
            'email_verified' => $user->email_verified_at !== null,
            'email_verified_at' => $user->email_verified_at?->toIso8601String(),
            'created_at' => $user->created_at?->toIso8601String(),
            'tenant_count' => $tenantCount,
        ];
    }

    private function parseDateFilter(string $value): ?Carbon
    {
        try {
            if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
                return null;
            }

            return Carbon::createFromFormat('Y-m-d', $value) ?: null;
        } catch (\Throwable) {
            return null;
        }
    }

    private function maybeRecordSupportCustomerView(
        Request $request,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        User $target,
    ): void {
        $role = $authorizer->roleForUser($request->user());
        if ($role === PlatformRole::Support) {
            $audit->recordSupportCustomerViewed($request->user(), $target);
        }
    }
}
