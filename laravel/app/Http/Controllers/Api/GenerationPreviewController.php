<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SiteRender\SitePreviewPathGuard;
use App\Support\SiteRender\SiteRenderException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class GenerationPreviewController extends Controller
{
    public function meta(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
        SitePreviewPathGuard $previewPaths,
    ): JsonResponse {
        $generation = $this->authorizedGeneration($request, $generationId, $projectAuthorizer);

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $manifestRelative = $previewPaths->manifestRelative($generation->project_id, $generationId);

        if (! $disk->exists($manifestRelative)) {
            return response()->json([
                'received' => false,
                'error_code' => 'preview_missing',
                'message' => 'Tiada pratonton. Jalankan render untuk penjanaan ini terlebih dahulu.',
            ], 404);
        }

        /** @var array<string, mixed> $manifest */
        $manifest = json_decode((string) $disk->get($manifestRelative), true, 512, JSON_THROW_ON_ERROR);

        return response()->json([
            'received' => true,
            'generation_id' => $generationId,
            'project_id' => $generation->project_id,
            'manifest' => $manifest,
            'preview' => [
                'entry_path' => 'pages/index.html',
                'entry_url' => "/api/generations/{$generationId}/preview/pages/index.html",
                'manifest_url' => "/api/generations/{$generationId}/preview/manifest.json",
            ],
        ]);
    }

    public function file(
        Request $request,
        string $generationId,
        string $filePath,
        ProjectAuthorizer $projectAuthorizer,
        SitePreviewPathGuard $previewPaths,
    ): BinaryFileResponse|JsonResponse {
        $generation = $this->authorizedGeneration($request, $generationId, $projectAuthorizer);

        try {
            [$absolutePath, $relativePath] = $previewPaths->resolveReadableFile(
                $generation->project_id,
                $generationId,
                $filePath,
            );
        } catch (SiteRenderException $exception) {
            $status = str_contains($exception->getMessage(), 'not found') ? 404 : 422;

            return response()->json([
                'received' => false,
                'error_code' => 'preview_unavailable',
                'message' => $exception->getMessage(),
            ], $status);
        }

        return response()->file($absolutePath, [
            'Content-Type' => $this->contentTypeFor($relativePath),
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, max-age=60',
        ]);
    }

    private function authorizedGeneration(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
    ): Generation {
        $generation = Generation::query()->findOrFail($generationId);
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $generation->project_id);

        return $generation;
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