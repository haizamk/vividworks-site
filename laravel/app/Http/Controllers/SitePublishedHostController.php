<?php

namespace App\Http\Controllers;

use App\Models\SitePublication;
use App\Support\SitePublish\SitePublishHost;
use App\Support\SitePublish\SitePublishSlug;
use App\Support\SiteRender\SiteReleaseFileResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SitePublishedHostController extends Controller
{
    public function __invoke(Request $request, string $publishSlug, ?string $path = null): BinaryFileResponse|JsonResponse
    {
        $slug = SitePublishSlug::normalize($publishSlug) ?? $publishSlug;
        if (! SitePublishSlug::isValid($slug)) {
            abort(404);
        }

        $publication = SitePublication::query()
            ->where('parent_host', SitePublishHost::parentHost())
            ->where('slug', $slug)
            ->first();

        if ($publication === null || $publication->active_release_id === null) {
            return response()->json([
                'message' => 'Laman belum diterbitkan.',
            ], 404);
        }

        $release = $publication->activeRelease;
        if ($release === null) {
            return response()->json([
                'message' => 'Release tidak tersedia.',
            ], 404);
        }

        $relative = SiteReleaseFileResponse::mapPublicPath($path ?? '');

        try {
            return SiteReleaseFileResponse::respond($release->storage_prefix, $relative);
        } catch (\Throwable) {
            abort(404);
        }
    }
}