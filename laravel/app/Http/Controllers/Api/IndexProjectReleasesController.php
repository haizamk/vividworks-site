<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteRelease;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\SitePublicationActivator;
use App\Support\SitePublish\SiteReleaseSummary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class IndexProjectReleasesController extends Controller
{
    public function __invoke(
        Request $request,
        string $projectId,
        ProjectAuthorizer $authorizer,
        SitePublicationActivator $publications,
    ): JsonResponse {
        $authorizer->assertUserOwnsProjectId($request->user(), $projectId);

        $publication = $publications->forProject($projectId);
        $activeId = $publication?->active_release_id;

        $releases = SiteRelease::query()
            ->where('project_id', $projectId)
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        return response()->json([
            'project_id' => $projectId,
            'active_release_id' => $activeId,
            'publication' => $publication === null ? null : [
                'published' => $publication->active_release_id !== null,
                'slug' => $publication->slug,
                'parent_host' => $publication->parent_host,
                'active_release_id' => $publication->active_release_id,
                'site_url' => $publication->publicBaseUrl().'/',
            ],
            'releases' => SiteReleaseSummary::mapMany($releases, $activeId),
        ]);
    }
}