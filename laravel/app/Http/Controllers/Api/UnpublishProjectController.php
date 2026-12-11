<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\SitePublish\SitePublicationActivator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnpublishProjectController extends Controller
{
    public function __invoke(
        Request $request,
        string $projectId,
        SitePublicationActivator $activator,
    ): JsonResponse {
        $publication = $activator->unpublish($request->user(), $projectId);

        return response()->json([
            'received' => true,
            'published' => false,
            'slug' => $publication->slug,
            'parent_host' => $publication->parent_host,
            'active_release_id' => null,
        ]);
    }
}