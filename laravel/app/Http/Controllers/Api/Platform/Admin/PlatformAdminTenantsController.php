<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformTenantAdminService; // pragma: allowlist secret
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class PlatformAdminTenantsController extends Controller // pragma: allowlist secret
{
    public function index(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $query = Tenant::query()->withCount('memberships');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('name')) {
            $nameTerm = '%'.strtolower(trim((string) $request->query('name'))).'%';
            $query->whereRaw('LOWER(name) LIKE ?', [$nameTerm]);
        }

        if ($request->filled('q')) {
            $term = '%'.strtolower(trim((string) $request->query('q'))).'%';
            $matchingTenantIds = [];

            if (Schema::hasTable('tenant_memberships')) {
                $matchingUserIds = User::query()
                    ->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$term])
                    ->pluck('id')
                    ->all();
                if ($matchingUserIds !== []) {
                    $matchingTenantIds = TenantMembership::query()
                        ->whereIn('user_id', $matchingUserIds)
                        ->pluck('tenant_id')
                        ->unique()
                        ->values()
                        ->all();
                }
            }

            $query->where(function ($sub) use ($term, $matchingTenantIds): void {
                $sub->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(slug) LIKE ?', [$term]);
                if ($matchingTenantIds !== []) {
                    $sub->orWhereIn('id', $matchingTenantIds);
                }
            });
        }

        $sortKey = (string) $request->query('sort', 'created_at');
        if (! in_array($sortKey, ['created_at', 'name', 'status'], true)) {
            $sortKey = 'created_at';
        }
        $defaultDir = $sortKey === 'name' ? 'asc' : 'desc';
        $sortDir = strtolower((string) $request->query('dir', $defaultDir)) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortKey, $sortDir);
        if ($sortKey !== 'created_at') {
            $query->orderByDesc('created_at');
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);
        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items());
        $tenantIds = $items->map(static fn (Tenant $t): string => (string) $t->getKey())->all();
        $canViewProjects = $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView);

        $ownerByTenant = [];
        if ($tenantIds !== [] && Schema::hasTable('tenant_memberships')) {
            $memberships = TenantMembership::query()
                ->with('user:id,name,email,account_status')
                ->whereIn('tenant_id', $tenantIds)
                ->orderByRaw("CASE WHEN LOWER(role) = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->get();
            foreach ($memberships as $m) {
                $tId = (string) $m->tenant_id;
                if (! array_key_exists($tId, $ownerByTenant) && $m->user !== null) {
                    $ownerByTenant[$tId] = [
                        'id' => $m->user->getKey(),
                        'name' => $m->user->name,
                        'email' => $m->user->email,
                        'account_status' => $m->user->getAttribute('account_status') ?? 'active',
                    ];
                }
            }
        }

        $websitesCountByTenant = [];
        $publishedCountByTenant = [];
        if ($canViewProjects && $tenantIds !== [] && Schema::hasTable('projects')) {
            $projects = Project::query()
                ->whereIn('tenant_id', $tenantIds)
                ->get(['tenant_id', 'project_id']);
            $projectIds = $projects->pluck('project_id')->unique()->values()->all();
            $publishedMap = [];
            if ($projectIds !== [] && Schema::hasTable('site_publications')) {
                $pubIds = SitePublication::query()
                    ->whereIn('project_id', $projectIds)
                    ->whereNotNull('active_release_id')
                    ->pluck('project_id')
                    ->all();
                $publishedMap = array_fill_keys($pubIds, true);
            }
            foreach ($projects as $project) {
                $tId = (string) $project->tenant_id;
                $websitesCountByTenant[$tId] = ($websitesCountByTenant[$tId] ?? 0) + 1;
                if (isset($publishedMap[$project->project_id])) {
                    $publishedCountByTenant[$tId] = ($publishedCountByTenant[$tId] ?? 0) + 1;
                }
            }
        }

        $lastActivityByTenant = [];
        if ($tenantIds !== [] && Schema::hasTable('platform_audit_events')) {
            $activityRows = PlatformAuditEvent::query()
                ->selectRaw('target_id, MAX(created_at) as last_activity_at')
                ->where('target_type', 'tenant')
                ->whereIn('target_id', $tenantIds)
                ->groupBy('target_id')
                ->get();
            foreach ($activityRows as $row) {
                if ($row->last_activity_at !== null) {
                    $lastActivityByTenant[(string) $row->target_id] = Carbon::parse($row->last_activity_at)->toIso8601String();
                }
            }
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

        $data = $items->map(function (Tenant $t) use (
            $canViewProjects,
            $ownerByTenant,
            $activeSubByTenant,
            $websitesCountByTenant,
            $publishedCountByTenant,
            $lastActivityByTenant,
        ): array {
            $tId = (string) $t->getKey();
            $activeSub = $activeSubByTenant[$tId] ?? null;

            return array_merge($this->tenantPayload($t), [
                'updated_at' => $t->updated_at?->toIso8601String(),
                'owner' => $ownerByTenant[$tId] ?? null,
                'active_plan_code' => $activeSub['plan_code'] ?? null,
                'active_subscription' => $activeSub,
                'websites_count' => $canViewProjects ? ($websitesCountByTenant[$tId] ?? 0) : null,
                'published_websites_count' => $canViewProjects ? ($publishedCountByTenant[$tId] ?? 0) : null,
                'last_activity_at' => $lastActivityByTenant[$tId] ?? null,
            ]);
        })->values();

        return response()->json([
            'data' => $data,
            'meta' => $this->paginationMeta($paginator),
        ]);
    }

    public function store(Request $request, PlatformTenantAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'owner_user_id' => ['required', 'uuid'],
            'slug' => ['sometimes', 'nullable', 'string', 'max:63'],
        ]);

        $tenant = $service->createBusinessAccount($request->user(), $validated);
        $tenant->loadCount('memberships');

        return response()->json([
            'data' => $this->tenantPayload($tenant),
        ], 201);
    }

    public function show(
        Request $request,
        string $tenantId,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        PlatformTenantAdminService $service,
    ): JsonResponse {
        $tenant = Tenant::query()->withCount('memberships')->whereKey($tenantId)->firstOrFail();
        $this->maybeRecordSupportTenantView($request, $audit, $authorizer, (string) $tenant->getKey());

        $canManage = $authorizer->hasPermission($request->user(), PlatformPermission::TenantsManage);
        $canManageSubscriptions = $authorizer->hasPermission($request->user(), PlatformPermission::SubscriptionsManage);
        $canViewUsers = $authorizer->hasPermission($request->user(), PlatformPermission::UsersView);
        $canViewProjects = $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsView);

        $activeSubscription = null;
        if (Schema::hasTable('subscriptions')) {
            $sub = Subscription::query()
                ->where('tenant_id', $tenantId)
                ->where('status', 'active')
                ->orderByDesc('starts_at')
                ->first();
            if ($sub !== null) {
                $activeSubscription = [
                    'id' => $sub->id,
                    'plan_code' => $sub->plan_code,
                    'status' => $sub->status,
                    'payment_provider' => $sub->payment_provider,
                    'provider_subscription_id' => $sub->provider_subscription_id,
                    'starts_at' => $sub->starts_at?->toIso8601String(),
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                ];
            }
        }

        $members = [];
        $owner = null;
        if (Schema::hasTable('tenant_memberships')) {
            $rawMemberships = TenantMembership::query()
                ->with('user:id,name,email,account_status,email_verified_at')
                ->where('tenant_id', $tenantId)
                ->orderByRaw("CASE WHEN LOWER(role) = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->get();

            foreach ($rawMemberships as $m) {
                $entry = [
                    'id' => $m->id,
                    'user_id' => $m->user_id,
                    'name' => $m->user?->name,
                    'email' => $m->user?->email,
                    'account_status' => $m->user?->getAttribute('account_status') ?? 'active',
                    'email_verified' => $m->user?->email_verified_at !== null,
                    'role' => $m->role,
                    'joined_at' => $m->joined_at?->toIso8601String(),
                ];
                $members[] = $entry;
                if ($owner === null && $m->user !== null) {
                    $owner = [
                        'id' => $m->user->getKey(),
                        'name' => $m->user->name,
                        'email' => $m->user->email,
                        'account_status' => $m->user->getAttribute('account_status') ?? 'active',
                        'email_verified' => $m->user->email_verified_at !== null,
                    ];
                }
            }
        }

        $websites = null;
        if ($canViewProjects && Schema::hasTable('projects')) {
            $projects = Project::query()
                ->where('tenant_id', $tenantId)
                ->orderByDesc('created_at')
                ->get();
            $projectIds = $projects->pluck('project_id')->unique()->values()->all();
            $pubsByProject = [];
            if ($projectIds !== [] && Schema::hasTable('site_publications')) {
                $pubs = SitePublication::query()->whereIn('project_id', $projectIds)->get();
                foreach ($pubs as $pub) {
                    $pubsByProject[$pub->project_id] = $pub;
                }
            }

            $websites = $projects->map(static function (Project $project) use ($pubsByProject): array {
                /** @var SitePublication|null $pub */
                $pub = $pubsByProject[$project->project_id] ?? null;
                $pubStatus = $pub === null
                    ? 'draft'
                    : ($pub->active_release_id !== null ? 'published' : 'unpublished');

                return [
                    'project_id' => $project->project_id,
                    'display_name' => $project->display_name,
                    'publication_status' => $pubStatus,
                    'public_url' => $pub !== null && $pub->active_release_id !== null ? $pub->publicBaseUrl() : null,
                    'created_at' => $project->created_at?->toIso8601String(),
                ];
            })->values()->all();
        }

        $recentActivity = [];
        if (Schema::hasTable('platform_audit_events')) {
            $recentActivity = PlatformAuditEvent::query()
                ->with('actor:id,name,email')
                ->where('target_type', 'tenant')
                ->where('target_id', $tenantId)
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
                        'previous_status' => isset($meta['previous_status']) && is_string($meta['previous_status']) ? $meta['previous_status'] : null,
                        'new_status' => isset($meta['new_status']) && is_string($meta['new_status']) ? $meta['new_status'] : null,
                        'reason' => isset($meta['reason']) && is_string($meta['reason']) ? $meta['reason'] : null,
                        'created_at' => $event->created_at?->toIso8601String(),
                    ];
                })
                ->values()
                ->all();
        }

        return response()->json([
            'data' => array_merge($this->tenantPayload($tenant), [
                'updated_at' => $tenant->updated_at?->toIso8601String(),
                'owner' => $owner,
                'active_plan_code' => $activeSubscription['plan_code'] ?? null,
                'active_subscription' => $activeSubscription,
                'members' => $members,
                'websites' => $websites,
                'recent_activity' => $recentActivity,
                'deletion_eligibility' => $service->deletionEligibility($tenant),
                'permissions' => [
                    'can_manage' => $canManage,
                    'can_manage_subscriptions' => $canManageSubscriptions,
                    'can_delete' => $authorizer->isSuperAdmin($request->user()),
                    'can_view_users' => $canViewUsers,
                    'can_view_projects' => $canViewProjects,
                ],
            ]),
        ]);
    }

    public function memberships(string $tenantId): JsonResponse
    {
        Tenant::query()->whereKey($tenantId)->firstOrFail();

        $memberships = TenantMembership::query()
            ->with('user:id,name,email,account_status')
            ->where('tenant_id', $tenantId)
            ->orderByDesc('joined_at')
            ->get()
            ->map(fn (TenantMembership $m) => [
                'id' => $m->id,
                'user_id' => $m->user_id,
                'name' => $m->user?->name,
                'email' => $m->user?->email,
                'account_status' => $m->user?->getAttribute('account_status') ?? 'active',
                'role' => $m->role,
                'joined_at' => $m->joined_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $memberships]);
    }

    public function update(Request $request, string $tenantId, PlatformTenantAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $tenant = Tenant::query()->whereKey($tenantId)->firstOrFail();
        $validated = $request->validate([
            'status' => ['sometimes', 'string', 'in:active,suspended,closed'],
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'slug' => ['sometimes', 'string', 'max:63'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        if (! array_key_exists('status', $validated) && ! array_key_exists('name', $validated) && ! array_key_exists('slug', $validated)) {
            throw ValidationException::withMessages([
                'tenant' => ['Sila berikan sekurang-kurangnya satu medan untuk dikemas kini.'],
            ]);
        }

        $updated = $service->updateBusinessAccount($request->user(), $tenant, $validated);
        $updated->loadCount('memberships');

        return response()->json(['data' => $this->tenantPayload($updated)]);
    }

    public function destroy(Request $request, string $tenantId, PlatformTenantAdminService $service, PlatformAuthorizer $authorizer): JsonResponse // pragma: allowlist secret
    {
        $authorizer->authorizeSuperAdmin($request->user());
        $tenant = Tenant::query()->whereKey($tenantId)->firstOrFail();
        $validated = $request->validate([
            'force' => ['sometimes', 'boolean'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $service->deleteBusinessAccount(
            $request->user(),
            $tenant,
            $validated['reason'] ?? null,
            (bool) ($validated['force'] ?? false),
        );

        return response()->json([
            'message' => 'Akaun Perniagaan telah dipadam secara kekal.',
            'deleted_tenant_id' => $tenantId,
        ]);
    }

    public function projects(Request $request, string $tenantId): JsonResponse
    {
        Tenant::query()->whereKey($tenantId)->firstOrFail();
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);

        $paginator = Project::query()
            ->where('tenant_id', $tenantId)
            ->orderByDesc('created_at')
            ->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (Project $p) => $this->projectPayload($p))->values(),
            'meta' => $this->paginationMeta($paginator),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function tenantPayload(Tenant $tenant): array
    {
        return [
            'id' => $tenant->getKey(),
            'name' => $tenant->name,
            'slug' => $tenant->slug,
            'status' => $tenant->status,
            'created_at' => $tenant->created_at?->toIso8601String(),
            'membership_count' => (int) ($tenant->memberships_count ?? $tenant->memberships()->count()),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function projectPayload(Project $project): array
    {
        return [
            'project_id' => $project->project_id,
            'public_id' => $project->public_id,
            'tenant_id' => $project->tenant_id,
            'display_name' => $project->display_name,
            'selected_template_id' => $project->selected_template_id,
            'created_at' => $project->created_at?->toIso8601String(),
        ];
    }

    /**
     * @param  \Illuminate\Contracts\Pagination\LengthAwarePaginator<int, mixed>  $paginator
     * @return array<string, int>
     */
    private function paginationMeta($paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
        ];
    }

    private function maybeRecordSupportTenantView(
        Request $request,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        string $tenantId,
    ): void {
        if ($authorizer->roleForUser($request->user()) === PlatformRole::Support) {
            $audit->recordSupportTenantViewed($request->user(), $tenantId);
        }
    }
}
