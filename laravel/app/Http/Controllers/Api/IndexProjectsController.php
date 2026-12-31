<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class IndexProjectsController extends Controller
{
    public function __invoke(Request $request, PersonalTenantResolver $tenantResolver): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'status' => ['sometimes', 'in:all,live,unpublished,trash'],
            'type' => ['sometimes', 'in:all,builder,suite'],
            'search' => ['sometimes', 'nullable', 'string', 'max:120'],
        ]);

        $tenant = $tenantResolver->requireForUser($request->user());
        $perPage = (int) ($validated['per_page'] ?? 20);
        $statusFilter = (string) ($validated['status'] ?? 'all');
        $typeFilter = (string) ($validated['type'] ?? 'all');
        $search = strtolower(trim((string) ($validated['search'] ?? '')));
        $hasSoftDeletes = Schema::hasColumn('projects', 'deleted_at');
        $hasPubs = Schema::hasTable('site_publications');

        // Build lightweight tenant-wide counts for tabs (all, live, unpublished, trash)
        $activeProjects = Project::query()
            ->where('tenant_id', $tenant->id)
            ->orderByDesc('updated_at')
            ->orderByDesc('created_at')
            ->get();

        $activeIds = $activeProjects->pluck('project_id')->all();
        $activePubs = $hasPubs && $activeIds !== []
            ? SitePublication::query()
                ->with('activeRelease')
                ->whereIn('project_id', $activeIds)
                ->get()
                ->keyBy('project_id')
            : collect();

        $liveCount = 0;
        $unpubCount = 0;
        foreach ($activeProjects as $proj) {
            $pub = $activePubs->get($proj->project_id);
            if ($pub !== null && $pub->active_release_id !== null) {
                $liveCount++;
            } else {
                $unpubCount++;
            }
        }

        $trashedCount = $hasSoftDeletes
            ? Project::onlyTrashed()->where('tenant_id', $tenant->id)->count()
            : 0;

        $counts = [
            'all' => $activeProjects->count(),
            'live' => $liveCount,
            'unpublished' => $unpubCount,
            'trash' => $trashedCount,
        ];

        // Choose base set according to status tab
        $candidateProjects = $statusFilter === 'trash' && $hasSoftDeletes
            ? Project::onlyTrashed()
                ->where('tenant_id', $tenant->id)
                ->orderByDesc('deleted_at')
                ->get()
            : $activeProjects;

        $candidateIds = $candidateProjects->pluck('project_id')->all();
        $latestByProject = $this->latestGenerationSummaries($candidateIds);
        $publicationsByProject = $this->publicationsByProject($candidateIds);
        $latestReleasesByProject = $this->latestReleasesByProject($candidateIds);

        $filtered = $candidateProjects->filter(function (Project $project) use ($statusFilter, $typeFilter, $search, $publicationsByProject, $latestReleasesByProject): bool {
            $pub = $publicationsByProject[$project->project_id] ?? null;
            $isLive = $pub !== null && $pub->active_release_id !== null;

            if ($statusFilter === 'live' && ! $isLive) {
                return false;
            }
            if ($statusFilter === 'unpublished' && $isLive) {
                return false;
            }

            if ($typeFilter !== 'all') {
                $suiteModule = $this->resolveSuiteModule($pub, $latestReleasesByProject[$project->project_id] ?? null);
                if ($typeFilter === 'suite' && $suiteModule === null) {
                    return false;
                }
                if ($typeFilter === 'builder' && $suiteModule !== null) {
                    return false;
                }
            }

            if ($search !== '') {
                $haystack = strtolower(
                    ($project->display_name ?? '').' '.
                    ($project->project_id ?? '').' '.
                    ($pub?->slug ?? '')
                );
                if (! str_contains($haystack, $search)) {
                    return false;
                }
            }

            return true;
        })->values();

        $total = $filtered->count();
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = max(1, min($lastPage, (int) ($validated['page'] ?? 1)));
        $slice = $filtered->slice(($page - 1) * $perPage, $perPage)->values();

        $data = $slice->map(function (Project $project) use ($latestByProject, $publicationsByProject, $latestReleasesByProject): array {
            $pub = $publicationsByProject[$project->project_id] ?? null;
            $latestRelease = $latestReleasesByProject[$project->project_id] ?? null;
            $suiteModule = $this->resolveSuiteModule($pub, $latestRelease);

            return [
                'project_id' => $project->project_id,
                'public_id' => $project->public_id,
                'display_name' => $project->display_name,
                'selected_template_id' => $project->selected_template_id,
                'created_at' => $project->created_at?->toIso8601String(),
                'updated_at' => $project->updated_at?->toIso8601String(),
                'deleted_at' => method_exists($project, 'getDeletedAtColumn') ? $project->deleted_at?->toIso8601String() : null,
                'latest_release_id' => $pub?->active_release_id ?? $latestRelease?->id,
                'suite_module' => $suiteModule,
                'latest_generation' => $latestByProject[$project->project_id] ?? null,
                'publication' => $pub === null ? null : [
                    'published' => $pub->active_release_id !== null,
                    'slug' => $pub->slug,
                    'parent_host' => $pub->parent_host,
                    'active_release_id' => $pub->active_release_id,
                    'site_url' => $pub->publicBaseUrl().'/',
                ],
            ];
        })->values();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => $lastPage,
                'counts' => $counts,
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
     * @param  list<string>  $projectIds
     * @return array<string, SitePublication>
     */
    private function publicationsByProject(array $projectIds): array
    {
        if ($projectIds === [] || ! Schema::hasTable('site_publications')) {
            return [];
        }

        $map = [];
        $publications = SitePublication::query()
            ->with('activeRelease')
            ->whereIn('project_id', $projectIds)
            ->get();

        foreach ($publications as $publication) {
            $map[$publication->project_id] = $publication;
        }

        return $map;
    }

    /**
     * @param  list<string>  $projectIds
     * @return array<string, SiteRelease>
     */
    private function latestReleasesByProject(array $projectIds): array
    {
        if ($projectIds === [] || ! Schema::hasTable('site_releases')) {
            return [];
        }

        $map = [];
        $releases = SiteRelease::query()
            ->whereIn('project_id', $projectIds)
            ->orderByDesc('created_at')
            ->get();

        foreach ($releases as $release) {
            if (! isset($map[$release->project_id])) {
                $map[$release->project_id] = $release;
            }
        }

        return $map;
    }

    /**
     * @return array{key: string, label: string, studio_path: string}|null
     */
    private function resolveSuiteModule(?SitePublication $pub, ?SiteRelease $latestRelease): ?array
    {
        $release = $pub?->activeRelease ?? $latestRelease;
        if ($release === null) {
            return null;
        }

        $manifest = is_array($release->manifest) ? $release->manifest : [];
        $template = strtolower(trim((string) ($manifest['template'] ?? '')));
        if ($template === '') {
            return null;
        }

        if (str_starts_with($template, 'kedai-moden')) {
            return ['key' => 'kedai-moden', 'label' => 'Kedai Moden', 'studio_path' => '/studio/modul'];
        }
        if (str_starts_with($template, 'sajian-moden')) {
            return ['key' => 'sajian-moden', 'label' => 'Sajian Moden', 'studio_path' => '/studio/modul'];
        }
        if (str_starts_with($template, 'stayloka')) {
            return ['key' => 'stayloka', 'label' => 'StayLoka', 'studio_path' => '/studio/stayloka'];
        }
        if (str_starts_with($template, 'servisloka')) {
            return ['key' => 'servisloka', 'label' => 'ServisLoka', 'studio_path' => '/studio/servisloka'];
        }
        if (str_starts_with($template, 'autopro')) {
            return ['key' => 'autopro', 'label' => 'AutoPro Garage', 'studio_path' => '/studio/autopro'];
        }

        return null;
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
