<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformTenantAdminService; // pragma: allowlist secret
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAdminTenantsController extends Controller // pragma: allowlist secret
{
    public function index(Request $request): JsonResponse
    {
        $query = Tenant::query()->withCount('memberships');
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }
        if ($request->filled('name')) {
            $query->where('name', 'like', '%'.$request->query('name').'%');
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (Tenant $t) => $this->tenantPayload($t))->values(),
            'meta' => $this->paginationMeta($paginator),
        ]);
    }

    public function show(Request $request, string $tenantId, PlatformAuditRecorder $audit, PlatformAuthorizer $authorizer): JsonResponse
    {
        $tenant = Tenant::query()->withCount('memberships')->whereKey($tenantId)->firstOrFail();
        $this->maybeRecordSupportTenantView($request, $audit, $authorizer, $tenant->getKey());

        return response()->json(['data' => $this->tenantPayload($tenant)]);
    }

    public function memberships(string $tenantId): JsonResponse
    {
        Tenant::query()->whereKey($tenantId)->firstOrFail();

        $memberships = TenantMembership::query()
            ->with('user:id,email')
            ->where('tenant_id', $tenantId)
            ->orderByDesc('joined_at')
            ->get()
            ->map(fn (TenantMembership $m) => [
                'id' => $m->id,
                'user_id' => $m->user_id,
                'email' => $m->user?->email,
                'role' => $m->role,
                'joined_at' => $m->joined_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $memberships]);
    }

    public function update(Request $request, string $tenantId, PlatformTenantAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $tenant = Tenant::query()->whereKey($tenantId)->firstOrFail();
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:active,suspended,closed'],
            'reason' => ['sometimes', 'string', 'max:500'],
        ]);

        $updated = $service->updateStatus($request->user(), $tenant, $validated['status'], $validated['reason'] ?? null);

        return response()->json(['data' => $this->tenantPayload($updated)]);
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
