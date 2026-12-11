<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteRelease;
use App\Support\SitePublish\SitePublicationActivator;
use App\Support\SitePublish\SiteReleaseSummary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RollbackProjectPublicationController extends Controller
{
    public function __invoke(
        Request $request,
        string $projectId,
        SitePublicationActivator $activator,
    ): JsonResponse {
        $validated = $request->validate([
            'release_id' => ['required', 'uuid'],
        ]);

        $release = SiteRelease::query()->findOrFail($validated['release_id']);
        $previousId = $activator->forProject($projectId)?->active_release_id;

        $publication = $activator->rollbackToRelease($request->user(), $projectId, $release);

        return response()->json([
            'received' => true,
            'rolled_back' => true,
            'previous_active_release_id' => $previousId,
            'active_release_id' => $publication->active_release_id,
            'slug' => $publication->slug,
            'parent_host' => $publication->parent_host,
            'urls' => [
                'site_url' => $publication->publicBaseUrl().'/',
            ],
            'release' => SiteReleaseSummary::map($release, $publication->active_release_id),
        ]);
    }
}