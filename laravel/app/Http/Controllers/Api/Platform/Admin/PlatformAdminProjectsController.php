<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformProjectAdminService; // pragma: allowlist secret
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class PlatformAdminProjectsController extends Controller // pragma: allowlist secret
{
    public function index(Request $request): JsonResponse
    {
        $query = Project::query()->with('tenant:id,name,slug,status');

        if ($request->filled('tenant_id')) {
            $query->where('tenant_id', (string) $request->query('tenant_id'));
        }

        if ($request->filled('user_id')) {
            $userId = (string) $request->query('user_id');
            $userTenantIds = Schema::hasTable('tenant_memberships')
                ? TenantMembership::query()
                    ->where('user_id', $userId)
                    ->pluck('tenant_id')
                    ->unique()
                    ->values()
                    ->all()
                : [];
            $query->where(function ($sub) use ($userId, $userTenantIds): void {
                $sub->where('created_by_user_id', $userId);
                if ($userTenantIds !== []) {
                    $sub->orWhereIn('tenant_id', $userTenantIds);
                }
            });
        }

        if ($request->filled('q')) {
            $rawTerm = strtolower(trim((string) $request->query('q')));
            $term = '%'.$rawTerm.'%';

            $matchingTenantIds = Tenant::query()
                ->whereRaw('LOWER(name) LIKE ?', [$term])
                ->orWhereRaw('LOWER(slug) LIKE ?', [$term])
                ->pluck('id')
                ->all();

            $matchingUserIds = User::query()
                ->whereRaw('LOWER(name) LIKE ?', [$term])
                ->orWhereRaw('LOWER(email) LIKE ?', [$term])
                ->pluck('id')
                ->all();

            if ($matchingUserIds !== [] && Schema::hasTable('tenant_memberships')) {
                $ownerTenantIds = TenantMembership::query()
                    ->whereIn('user_id', $matchingUserIds)
                    ->pluck('tenant_id')
                    ->all();
                $matchingTenantIds = array_values(array_unique(array_merge($matchingTenantIds, $ownerTenantIds)));
            }

            $matchingPublicationProjectIds = Schema::hasTable('site_publications')
                ? SitePublication::query()
                    ->whereRaw('LOWER(slug) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(parent_host) LIKE ?', [$term])
                    ->pluck('project_id')
                    ->all()
                : [];

            $query->where(function ($sub) use ($term, $matchingTenantIds, $matchingUserIds, $matchingPublicationProjectIds): void {
                $sub->whereRaw('LOWER(display_name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(project_id) LIKE ?', [$term]);
                if ($matchingTenantIds !== []) {
                    $sub->orWhereIn('tenant_id', $matchingTenantIds);
                }
                if ($matchingUserIds !== []) {
                    $sub->orWhereIn('created_by_user_id', $matchingUserIds);
                }
                if ($matchingPublicationProjectIds !== []) {
                    $sub->orWhereIn('project_id', $matchingPublicationProjectIds);
                }
            });
        }

        if ($request->filled('publication_status') && Schema::hasTable('site_publications')) {
            $pubFilter = strtolower((string) $request->query('publication_status'));
            if ($pubFilter === 'published') {
                $ids = SitePublication::query()
                    ->whereNotNull('active_release_id')
                    ->pluck('project_id')
                    ->all();
                $query->whereIn('project_id', $ids === [] ? ['__none__'] : $ids);
            } elseif ($pubFilter === 'unpublished') {
                $ids = SitePublication::query()
                    ->whereNull('active_release_id')
                    ->pluck('project_id')
                    ->all();
                $query->whereIn('project_id', $ids === [] ? ['__none__'] : $ids);
            } elseif ($pubFilter === 'draft') {
                $ids = SitePublication::query()->pluck('project_id')->all();
                if ($ids !== []) {
                    $query->whereNotIn('project_id', $ids);
                }
            }
        }

        if ($request->filled('generation_status') && Schema::hasTable('generations')) {
            $genFilter = strtolower((string) $request->query('generation_status'));
            $latestStatuses = $this->latestGenerationStatusesMap();

            if ($genFilter === 'none') {
                $withGen = array_keys($latestStatuses);
                if ($withGen !== []) {
                    $query->whereNotIn('project_id', $withGen);
                }
            } elseif ($genFilter === 'running') {
                $matched = array_keys(array_filter(
                    $latestStatuses,
                    static fn (string $st): bool => in_array($st, ['queued', 'processing', 'running'], true),
                ));
                $query->whereIn('project_id', $matched === [] ? ['__none__'] : $matched);
            } elseif ($genFilter === 'completed') {
                $matched = array_keys(array_filter(
                    $latestStatuses,
                    static fn (string $st): bool => in_array($st, ['completed', 'succeeded'], true),
                ));
                $query->whereIn('project_id', $matched === [] ? ['__none__'] : $matched);
            } elseif ($genFilter === 'failed') {
                $matched = array_keys(array_filter(
                    $latestStatuses,
                    static fn (string $st): bool => $st === 'failed',
                ));
                $query->whereIn('project_id', $matched === [] ? ['__none__'] : $matched);
            }
        }

        $sortKey = (string) $request->query('sort', 'created_at');
        if (! in_array($sortKey, ['created_at', 'updated_at', 'display_name'], true)) {
            $sortKey = 'created_at';
        }
        $defaultDir = $sortKey === 'display_name' ? 'asc' : 'desc';
        $sortDir = strtolower((string) $request->query('dir', $defaultDir)) === 'asc' ? 'asc' : 'desc';
        $query->orderBy($sortKey, $sortDir);
        if ($sortKey !== 'created_at') {
            $query->orderByDesc('created_at');
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);
        $paginator = $query->paginate($perPage);

        $items = collect($paginator->items());
        $projectIds = $items->pluck('project_id')->unique()->values()->all();
        $tenantIds = $items->pluck('tenant_id')->unique()->values()->all();
        $creatorIds = $items->pluck('created_by_user_id')->filter()->unique()->values()->all();

        $publicationsByProject = [];
        if ($projectIds !== [] && Schema::hasTable('site_publications')) {
            $pubs = SitePublication::query()->whereIn('project_id', $projectIds)->get();
            foreach ($pubs as $pub) {
                $publicationsByProject[$pub->project_id] = $pub;
            }
        }

        $releasesCountByProject = [];
        if ($projectIds !== [] && Schema::hasTable('site_releases')) {
            $relRows = DB::table('site_releases')
                ->selectRaw('project_id, COUNT(*) as total')
                ->whereIn('project_id', $projectIds)
                ->groupBy('project_id')
                ->get();
            foreach ($relRows as $row) {
                $releasesCountByProject[(string) $row->project_id] = (int) $row->total;
            }
        }

        $latestGenByProject = [];
        if ($projectIds !== [] && Schema::hasTable('generations')) {
            $gens = Generation::query()
                ->select(['id', 'project_id', 'status', 'created_at', 'completed_at'])
                ->whereIn('project_id', $projectIds)
                ->orderByDesc('created_at')
                ->get();
            foreach ($gens as $gen) {
                if (! array_key_exists($gen->project_id, $latestGenByProject)) {
                    $latestGenByProject[$gen->project_id] = $gen;
                }
            }
        }

        $ownerByTenant = [];
        if ($tenantIds !== [] && Schema::hasTable('tenant_memberships')) {
            $memberships = TenantMembership::query()
                ->with('user:id,name,email,account_status')
                ->whereIn('tenant_id', $tenantIds)
                ->orderByRaw("CASE WHEN LOWER(role) = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->get();
            foreach ($memberships as $m) {
                if (! array_key_exists($m->tenant_id, $ownerByTenant) && $m->user !== null) {
                    $ownerByTenant[$m->tenant_id] = $m->user;
                }
            }
        }

        $creatorsById = $creatorIds !== []
            ? User::query()->whereIn('id', $creatorIds)->get(['id', 'name', 'email', 'account_status'])->keyBy('id')
            : collect();

        $data = $items->map(function (Project $project) use (
            $publicationsByProject,
            $releasesCountByProject,
            $latestGenByProject,
            $ownerByTenant,
            $creatorsById,
        ): array {
            /** @var SitePublication|null $pub */
            $pub = $publicationsByProject[$project->project_id] ?? null;
            $pubStatus = $this->resolvePublicationStatus($pub);

            /** @var Generation|null $gen */
            $gen = $latestGenByProject[$project->project_id] ?? null;

            /** @var User|null $owner */
            $owner = $ownerByTenant[$project->tenant_id] ?? $creatorsById->get($project->created_by_user_id);

            return array_merge($this->projectPayload($project), [
                'updated_at' => $project->updated_at?->toIso8601String(),
                'tenant' => $project->tenant ? [
                    'id' => $project->tenant->id,
                    'name' => $project->tenant->name,
                    'slug' => $project->tenant->slug,
                    'status' => $project->tenant->status,
                ] : null,
                'owner' => $owner ? [
                    'id' => $owner->getKey(),
                    'name' => $owner->name,
                    'email' => $owner->email,
                    'account_status' => $owner->getAttribute('account_status') ?? 'active',
                ] : null,
                'publication_status' => $pubStatus,
                'public_url' => $pub !== null && $pub->active_release_id !== null ? $pub->publicBaseUrl() : null,
                'subdomain_slug' => $pub?->slug,
                'releases_count' => $releasesCountByProject[$project->project_id] ?? 0,
                'latest_generation_status' => $gen ? strtolower((string) $gen->status) : null,
            ]);
        })->values();

        $templates = array_values(array_map(
            static fn (array $profile): array => [
                'id' => $profile['id'],
                'name' => $profile['name'],
                'category' => $profile['category'],
            ],
            ActiveTemplateCatalogue::profiles(),
        ));

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'templates' => $templates,
        ]);
    }

    public function show(
        Request $request,
        string $projectId,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        PlatformProjectAdminService $service,
    ): JsonResponse {
        $project = Project::query()->with('tenant:id,name,slug,status')->where('project_id', $projectId)->firstOrFail();
        $this->maybeRecordSupportProjectView($request, $audit, $authorizer, $project);

        $members = [];
        $owner = null;
        if (Schema::hasTable('tenant_memberships')) {
            $rawMemberships = TenantMembership::query()
                ->with('user:id,name,email,account_status,email_verified_at')
                ->where('tenant_id', $project->tenant_id)
                ->orderByRaw("CASE WHEN LOWER(role) = 'owner' THEN 0 ELSE 1 END")
                ->orderBy('joined_at')
                ->get();

            foreach ($rawMemberships as $m) {
                if ($m->user === null) {
                    continue;
                }
                $entry = [
                    'user_id' => $m->user->getKey(),
                    'name' => $m->user->name,
                    'email' => $m->user->email,
                    'account_status' => $m->user->getAttribute('account_status') ?? 'active',
                    'email_verified' => $m->user->email_verified_at !== null,
                    'role' => $m->role,
                    'joined_at' => $m->joined_at?->toIso8601String(),
                ];
                $members[] = $entry;
                if ($owner === null) {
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

        if ($owner === null && $project->created_by_user_id !== null) {
            $creator = User::query()->whereKey($project->created_by_user_id)->first(['id', 'name', 'email', 'account_status', 'email_verified_at']);
            if ($creator !== null) {
                $owner = [
                    'id' => $creator->getKey(),
                    'name' => $creator->name,
                    'email' => $creator->email,
                    'account_status' => $creator->getAttribute('account_status') ?? 'active',
                    'email_verified' => $creator->email_verified_at !== null,
                ];
            }
        }

        $profile = null;
        if (Schema::hasTable('project_profiles')) {
            $profileRow = ProjectProfile::query()->where('project_id', $project->id)->first();
            if ($profileRow !== null) {
                $profile = [
                    'business_name' => $profileRow->business_name,
                    'primary_email' => $profileRow->primary_email,
                    'primary_phone' => $profileRow->primary_phone,
                    'primary_whatsapp' => $profileRow->primary_whatsapp,
                    'business_address' => $profileRow->business_address,
                ];
            }
        }

        $pub = Schema::hasTable('site_publications')
            ? SitePublication::query()->where('project_id', $project->project_id)->first()
            : null;
        $pubStatus = $this->resolvePublicationStatus($pub);

        $releasesCount = 0;
        $latestRelease = null;
        if (Schema::hasTable('site_releases')) {
            $releasesCount = SiteRelease::query()->where('project_id', $project->project_id)->count();
            $rel = SiteRelease::query()
                ->where('project_id', $project->project_id)
                ->orderByDesc('created_at')
                ->first(['id', 'total_bytes', 'created_at']);
            if ($rel !== null) {
                $latestRelease = [
                    'id' => $rel->id,
                    'total_bytes' => $rel->total_bytes,
                    'created_at' => $rel->created_at?->toIso8601String(),
                ];
            }
        }

        $generationsCount = 0;
        $latestGeneration = null;
        if (Schema::hasTable('generations')) {
            $generationsCount = Generation::query()->where('project_id', $project->project_id)->count();
            $gen = Generation::query()
                ->where('project_id', $project->project_id)
                ->orderByDesc('created_at')
                ->first(['id', 'status', 'created_at', 'completed_at']);
            if ($gen !== null) {
                $latestGeneration = [
                    'id' => $gen->id,
                    'status' => strtolower((string) $gen->status),
                    'created_at' => $gen->created_at?->toIso8601String(),
                    'completed_at' => $gen->completed_at?->toIso8601String(),
                ];
            }
        }

        $recentActivity = [];
        if (Schema::hasTable('platform_audit_events')) {
            $recentActivity = PlatformAuditEvent::query()
                ->with('actor:id,name,email')
                ->where('target_type', 'project')
                ->where(static function ($sub) use ($project): void {
                    $sub->where('target_id', (string) $project->getKey())
                        ->orWhere('metadata->project_id', $project->project_id);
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
                        'slug' => isset($meta['slug']) && is_string($meta['slug']) ? $meta['slug'] : null,
                        'created_at' => $event->created_at?->toIso8601String(),
                    ];
                })
                ->values()
                ->all();
        }

        $canManage = $authorizer->hasPermission($request->user(), PlatformPermission::ProjectsManage);
        $canViewUsers = $authorizer->hasPermission($request->user(), PlatformPermission::UsersView);
        $canViewTenants = $authorizer->hasPermission($request->user(), PlatformPermission::TenantsView);

        return response()->json([
            'data' => array_merge($this->projectPayload($project), [
                'updated_at' => $project->updated_at?->toIso8601String(),
                'tenant' => $project->tenant ? [
                    'id' => $project->tenant->id,
                    'name' => $project->tenant->name,
                    'slug' => $project->tenant->slug,
                    'status' => $project->tenant->status,
                ] : null,
                'owner' => $owner,
                'members' => $members,
                'profile' => $profile,
                'publication_status' => $pubStatus,
                'publication' => $pub ? [
                    'id' => $pub->id,
                    'slug' => $pub->slug,
                    'parent_host' => $pub->parent_host,
                    'public_url' => $pub->active_release_id !== null ? $pub->publicBaseUrl() : null,
                    'active_release_id' => $pub->active_release_id,
                    'updated_at' => $pub->updated_at?->toIso8601String(),
                ] : null,
                'releases_count' => $releasesCount,
                'latest_release' => $latestRelease,
                'generations_count' => $generationsCount,
                'latest_generation' => $latestGeneration,
                'recent_activity' => $recentActivity,
                'deletion_eligibility' => $service->deletionEligibility($project),
                'lifecycle_capabilities' => [
                    'can_publish' => $canManage && $releasesCount > 0 && $pubStatus !== 'published',
                    'can_unpublish' => $canManage && $pubStatus === 'published',
                    'has_project_status_column' => false,
                ],
                'permissions' => [
                    'can_manage' => $canManage,
                    'can_delete' => $authorizer->isSuperAdmin($request->user()),
                    'can_view_users' => $canViewUsers,
                    'can_view_tenants' => $canViewTenants,
                ],
            ]),
        ]);
    }

    public function store(Request $request, string $tenantId, PlatformProjectAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $tenant = Tenant::query()->whereKey($tenantId)->firstOrFail();
        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:255'],
            'selected_template_id' => ['nullable', 'string', 'max:120'],
            'creation_request_id' => ['nullable', 'string', 'max:100', 'regex:/^wpc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i'],
        ]);

        $project = $service->createForTenant($request->user(), $tenant, $validated, $request->user());

        return response()->json(['data' => $this->projectPayload($project)], 201);
    }

    public function update(Request $request, string $projectId, PlatformProjectAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $validated = $request->validate([
            'display_name' => ['sometimes', 'string', 'max:255'],
            'selected_template_id' => ['nullable', 'string', 'max:120'],
        ]);

        $updated = $service->updateProject($request->user(), $project, $validated);

        return response()->json(['data' => $this->projectPayload($updated)]);
    }

    public function publish(Request $request, string $projectId, PlatformProjectAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $validated = $request->validate([
            'slug' => ['sometimes', 'nullable', 'string', 'max:63'],
            'release_id' => ['sometimes', 'nullable', 'uuid'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $publication = $service->publishProject(
            $request->user(),
            $project,
            $validated['slug'] ?? null,
            $validated['release_id'] ?? null,
            $validated['reason'] ?? null,
        );

        return response()->json([
            'message' => 'Laman web berjaya diterbitkan.',
            'data' => [
                'project_id' => $project->project_id,
                'publication_status' => 'published',
                'publication' => [
                    'id' => $publication->id,
                    'slug' => $publication->slug,
                    'parent_host' => $publication->parent_host,
                    'public_url' => $publication->publicBaseUrl(),
                    'active_release_id' => $publication->active_release_id,
                    'updated_at' => $publication->updated_at?->toIso8601String(),
                ],
            ],
        ]);
    }

    public function unpublish(Request $request, string $projectId, PlatformProjectAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $validated = $request->validate([
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);

        $publication = $service->unpublishProject(
            $request->user(),
            $project,
            $validated['reason'] ?? null,
        );

        return response()->json([
            'message' => 'Penerbitan laman web telah dibatalkan.',
            'data' => [
                'project_id' => $project->project_id,
                'publication_status' => 'unpublished',
                'publication' => [
                    'id' => $publication->id,
                    'slug' => $publication->slug,
                    'parent_host' => $publication->parent_host,
                    'public_url' => null,
                    'active_release_id' => null,
                    'updated_at' => $publication->updated_at?->toIso8601String(),
                ],
            ],
        ]);
    }

    public function destroy(Request $request, string $projectId, PlatformProjectAdminService $service, PlatformAuthorizer $authorizer): JsonResponse // pragma: allowlist secret
    {
        $authorizer->authorizeSuperAdmin($request->user());
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $validated = $request->validate([
            'force' => ['sometimes', 'boolean'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:500'],
        ]);
        $service->deleteProject(
            $request->user(),
            $project,
            $validated['reason'] ?? null,
            (bool) ($validated['force'] ?? false),
        );

        return response()->json(['message' => 'Projek dipadam.']);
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

    private function resolvePublicationStatus(?SitePublication $publication): string
    {
        if ($publication === null) {
            return 'draft';
        }

        return $publication->active_release_id !== null ? 'published' : 'unpublished';
    }

    /**
     * @return array<string, string>
     */
    private function latestGenerationStatusesMap(): array
    {
        $rows = Generation::query()
            ->select(['project_id', 'status', 'created_at'])
            ->orderByDesc('created_at')
            ->get();

        $map = [];
        foreach ($rows as $row) {
            if (! array_key_exists($row->project_id, $map)) {
                $map[$row->project_id] = strtolower((string) $row->status);
            }
        }

        return $map;
    }

    private function maybeRecordSupportProjectView(
        Request $request,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        Project $project,
    ): void {
        if ($authorizer->roleForUser($request->user()) === PlatformRole::Support) {
            $audit->recordSupportProjectViewed(
                $request->user(),
                (string) $project->getKey(),
                $project->project_id,
                $project->tenant_id,
            );
        }
    }
}
