<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Support\GrapesEditor\GrapesDraftRenderOverlay;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SiteRender\SiteRenderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class StoreGenerationGrapesDraftController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
        SiteRenderService $renderService,
        GrapesDraftRenderOverlay $overlay,
    ): JsonResponse {
        $generation = Generation::query()->findOrFail($generationId);
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $generation->project_id);

        if ($generation->sitespec === null) {
            return response()->json([
                'received' => false,
                'error_code' => 'sitespec_missing',
                'message' => 'SiteSpec belum tersedia; tidak boleh simpan draf editor.',
            ], 422);
        }

        $validated = $request->validate([
            'html' => ['required', 'string', 'max:500000'],
            'css' => ['nullable', 'string', 'max:200000'],
            'rerender' => ['sometimes', 'boolean'],
        ]);

        $savedAt = Carbon::now()->utc()->toIso8601String();
        $generation->grapes_editor_draft = [
            'html' => $validated['html'],
            'css' => $validated['css'] ?? '',
            'saved_at' => $savedAt,
            'source' => 'grapesjs',
        ];
        $generation->save();

        $rerender = (bool) ($validated['rerender'] ?? true);
        $renderApplied = false;
        if ($rerender) {
            $result = $renderService->renderGeneration($generationId);
            if ($result->success) {
                $renderApplied = $overlay->applyToRenderedOutput($generation->fresh());
            }
        }

        return response()->json([
            'received' => true,
            'generation_id' => $generationId,
            'project_id' => $generation->project_id,
            'saved_at' => $savedAt,
            'has_grapes_draft' => true,
            'preview_updated' => $renderApplied,
        ]);
    }
}