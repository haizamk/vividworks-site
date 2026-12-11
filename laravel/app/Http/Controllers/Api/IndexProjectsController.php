<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\Project;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IndexProjectsController extends Controller
{
    public function __invoke(Request $request, PersonalTenantResolver $tenantResolver): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $tenant = $tenantResolver->requireForUser($request->user());
        $perPage = (int) ($validated['per_page'] ?? 20);

        $paginator = Project::query()
            ->where('tenant_id', $tenant->id)
            ->orderByDesc('created_at')
            ->paginate($perPage);

        $projectIds = $paginator->getCollection()->pluck('project_id')->all();
        $latestByProject = $this->latestGenerationSummaries($projectIds);

        $data = $paginator->getCollection()->map(function (Project $project) use ($latestByProject): array {
            return [
                'project_id' => $project->project_id,
                'public_id' => $project->public_id,
                'display_name' => $project->display_name,
                'selected_template_id' => $project->selected_template_id,
                'created_at' => $project->created_at?->toIso8601String(),
                'latest_generation' => $latestByProject[$project->project_id] ?? null,
            ];
        })->values();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        ]);
    }

    /**
     * @param  list<string>  $projectIds
     * @return array<string, array<string, mixed>>
     */
    private function latestGenerationSummaries(array $projectIds): array
    {
        if ($projectIds === []) {
            return [];
        }

        $summaries = [];
        $generations = Generation::query()
            ->whereIn('project_id', $projectIds)
            ->orderByDesc('created_at')
            ->get();

        foreach ($generations as $generation) {
            if (isset($summaries[$generation->project_id])) {
                continue;
            }
            $summaries[$generation->project_id] = $this->generationSummary($generation);
        }

        return $summaries;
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