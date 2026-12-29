<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\Project;
use App\Models\SitePublication;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class ShowProjectController extends Controller
{
    public function __invoke(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $projectAuthorizer,
    ): JsonResponse {
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $projectId);

        $tenant = $tenantResolver->requireForUser($request->user());

        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $latestGeneration = Generation::query()
            ->where('project_id', $project->project_id)
            ->orderByDesc('created_at')
            ->first();

        $publication = Schema::hasTable('site_publications')
            ? SitePublication::query()->where('project_id', $project->project_id)->first()
            : null;

        return response()->json([
            'project_id' => $project->project_id,
            'public_id' => $project->public_id,
            'display_name' => $project->display_name,
            'selected_template_id' => $project->selected_template_id,
            'latest_generation' => $latestGeneration === null
                ? null
                : $this->generationSummary($latestGeneration),
            'publication' => $publication === null ? null : [
                'published' => $publication->active_release_id !== null,
                'slug' => $publication->slug,
                'parent_host' => $publication->parent_host,
                'active_release_id' => $publication->active_release_id,
                'site_url' => $publication->publicBaseUrl().'/',
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function generationSummary(Generation $generation): array
    {
        $attempt = $generation->currentAttempt;

        return [
            'generation_id' => $generation->id,
            'request_id' => $generation->request_id,
            'status' => $generation->status,
            'attempt_status' => $attempt?->status,
            'has_sitespec' => $generation->sitespec !== null,
        ];
    }
}