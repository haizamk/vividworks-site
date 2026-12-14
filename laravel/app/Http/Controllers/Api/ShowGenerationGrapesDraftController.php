<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Support\Identity\ProjectAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShowGenerationGrapesDraftController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
    ): JsonResponse {
        $generation = Generation::query()->findOrFail($generationId);
        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $generation->project_id);

        $draft = $generation->grapes_editor_draft;
        if (! is_array($draft) || ! is_string($draft['html'] ?? null) || trim($draft['html']) === '') {
            return response()->json([
                'error_code' => 'grapes_draft_missing',
                'message' => 'Tiada draf Grapes untuk penjanaan ini.',
            ], 404);
        }

        return response()->json([
            'generation_id' => $generation->id,
            'project_id' => $generation->project_id,
            'html' => $draft['html'],
            'css' => is_string($draft['css'] ?? null) ? $draft['css'] : '',
            'saved_at' => is_string($draft['saved_at'] ?? null) ? $draft['saved_at'] : null,
        ]);
    }
}