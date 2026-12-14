<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\GrapesEditor\GrapesDraftRenderOverlay;
use App\Support\SiteRender\SitePreviewPathGuard;
use App\Support\SiteRender\SiteRenderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class RenderGenerationController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
        SiteRenderService $renderService,
        SitePreviewPathGuard $previewPaths,
        GrapesDraftRenderOverlay $grapesOverlay,
    ): JsonResponse {
        $generation = Generation::query()->findOrFail($generationId);
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $generation->project_id);

        $result = $renderService->renderGeneration($generationId);
        if ($result->success) {
            $grapesOverlay->applyToRenderedOutput($generation->fresh());
        }
        if (! $result->success) {
            return response()->json([
                'received' => false,
                'error_code' => 'render_failed',
                'message' => $result->errorMessage ?? 'Render failed.',
            ], 422);
        }

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $manifestRelative = $previewPaths->manifestRelative($generation->project_id, $generationId);

        return response()->json([
            'received' => true,
            'generation_id' => $generationId,
            'project_id' => $generation->project_id,
            'manifest' => $result->manifest,
            'output_sha256' => is_array($result->manifest) ? ($result->manifest['output_sha256'] ?? null) : null,
            'preview' => [
                'entry_path' => 'pages/index.html',
                'entry_url' => "/api/generations/{$generationId}/preview/pages/index.html",
                'manifest_url' => "/api/generations/{$generationId}/preview/manifest.json",
                'manifest_exists' => $disk->exists($manifestRelative),
            ],
        ]);
    }
}