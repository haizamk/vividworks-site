<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\SiteRender\SiteReleasePublisher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublishGenerationController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        SiteReleasePublisher $publisher,
    ): JsonResponse {
        $result = $publisher->publish($request->user(), $generationId);

        if (! $result->success || $result->release === null) {
            $status = match ($result->errorCode) {
                'no_sitespec' => 422,
                'render_failed', 'invalid_manifest' => 422,
                default => 422,
            };

            return response()->json([
                'received' => false,
                'error_code' => $result->errorCode,
                'message' => $result->errorMessage,
            ], $status);
        }

        $release = $result->release;
        $entryPath = $publisher->entryRelativePath();

        return response()->json([
            'received' => true,
            'release_id' => $release->id,
            'generation_id' => $release->generation_id,
            'project_id' => $release->project_id,
            'output_sha256' => $release->output_sha256,
            'manifest' => $release->manifest,
            'urls' => [
                'entry_path' => $entryPath,
                'entry_url' => url("/api/site-releases/{$release->id}/{$entryPath}"),
                'manifest_url' => url("/api/site-releases/{$release->id}/manifest.json"),
            ],
        ], 201);
    }
}