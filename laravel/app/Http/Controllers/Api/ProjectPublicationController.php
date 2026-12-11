<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteRelease;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\SitePublicationActivator;
use App\Support\SitePublish\SitePublishHost;
use App\Support\SitePublish\SiteReleaseSummary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectPublicationController extends Controller
{
    public function show(Request $request, string $projectId, ProjectAuthorizer $authorizer): JsonResponse
    {
        $authorizer->assertUserOwnsProjectId($request->user(), $projectId);

        $publication = app(SitePublicationActivator::class)->forProject($projectId);
        if ($publication === null) {
            return response()->json([
                'published' => false,
                'parent_host' => SitePublishHost::parentHost(),
            ]);
        }

        $activeRelease = $publication->activeRelease;

        return response()->json([
            'published' => $publication->active_release_id !== null,
            'slug' => $publication->slug,
            'parent_host' => $publication->parent_host,
            'active_release_id' => $publication->active_release_id,
            'release_count' => SiteRelease::query()->where('project_id', $projectId)->count(),
            'active_release' => $activeRelease === null
                ? null
                : SiteReleaseSummary::map($activeRelease, $publication->active_release_id),
            'urls' => [
                'site_url' => $publication->publicBaseUrl().'/',
            ],
        ]);
    }

    public function update(Request $request, string $projectId, SitePublicationActivator $activator): JsonResponse
    {
        $validated = $request->validate([
            'slug' => ['required', 'string', 'max:63'],
            'release_id' => ['required', 'uuid'],
        ]);

        $release = SiteRelease::query()->findOrFail($validated['release_id']);
        $publication = $activator->activate($request->user(), $projectId, $validated['slug'], $release);

        return response()->json([
            'published' => true,
            'slug' => $publication->slug,
            'parent_host' => $publication->parent_host,
            'active_release_id' => $publication->active_release_id,
            'urls' => [
                'site_url' => $publication->publicBaseUrl().'/',
            ],
        ]);
    }
}