<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Tenant;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformProjectAdminService; // pragma: allowlist secret
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAdminProjectsController extends Controller // pragma: allowlist secret
{
    public function show(Request $request, string $projectId, PlatformAuditRecorder $audit, PlatformAuthorizer $authorizer): JsonResponse
    {
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $this->maybeRecordSupportProjectView($request, $audit, $authorizer, $project);

        return response()->json(['data' => $this->projectPayload($project)]);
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

    public function destroy(Request $request, string $projectId, PlatformProjectAdminService $service): JsonResponse // pragma: allowlist secret
    {
        $project = Project::query()->where('project_id', $projectId)->firstOrFail();
        $request->validate(['reason' => ['sometimes', 'string', 'max:500']]);
        $service->deleteProject($request->user(), $project, $request->input('reason'));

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
