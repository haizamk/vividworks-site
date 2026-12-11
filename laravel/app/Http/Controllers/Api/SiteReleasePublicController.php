<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SiteRelease;
use App\Support\SiteRender\ReleaseStoragePaths;
use App\Support\SiteRender\SiteRenderException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * Capability-URL hosting for immutable releases (unguessable release UUID).
 */
class SiteReleasePublicController extends Controller
{
    public function meta(string $releaseId): JsonResponse
    {
        $release = SiteRelease::query()->findOrFail($releaseId);
        $entryPath = 'pages/index.html';

        return response()->json([
            'release_id' => $release->id,
            'project_id' => $release->project_id,
            'generation_id' => $release->generation_id,
            'output_sha256' => $release->output_sha256,
            'manifest' => $release->manifest,
            'urls' => [
                'entry_path' => $entryPath,
                'entry_url' => url("/api/site-releases/{$release->id}/{$entryPath}"),
            ],
        ]);
    }

    public function file(Request $request, string $releaseId, string $filePath): BinaryFileResponse|JsonResponse
    {
        $release = SiteRelease::query()->findOrFail($releaseId);

        try {
            [$absolutePath, $relativePath] = ReleaseStoragePaths::resolveReadableFile(
                $release->storage_prefix,
                $filePath,
            );
        } catch (SiteRenderException $exception) {
            $status = str_contains($exception->getMessage(), 'not found') ? 404 : 422;

            return response()->json([
                'received' => false,
                'error_code' => 'release_unavailable',
                'message' => $exception->getMessage(),
            ], $status);
        }

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        if (! $disk->exists($release->storage_prefix.'/'.$relativePath)) {
            return response()->json([
                'received' => false,
                'error_code' => 'release_unavailable',
                'message' => 'Release file not found.',
            ], 404);
        }

        return response()->file($absolutePath, [
            'Content-Type' => $this->contentTypeFor($relativePath),
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }

    private function contentTypeFor(string $relativePath): string
    {
        return match (true) {
            str_ends_with($relativePath, '.html') => 'text/html; charset=UTF-8',
            str_ends_with($relativePath, '.css') => 'text/css; charset=UTF-8',
            str_ends_with($relativePath, '.json') => 'application/json; charset=UTF-8',
            default => 'application/octet-stream',
        };
    }
}