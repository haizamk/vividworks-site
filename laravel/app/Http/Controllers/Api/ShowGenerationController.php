<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Generation;
use App\Support\Identity\ProjectAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShowGenerationController extends Controller
{
    public function __invoke(
        Request $request,
        string $generationId,
        ProjectAuthorizer $projectAuthorizer,
    ): JsonResponse {
        $generation = Generation::query()->findOrFail($generationId);

        $projectAuthorizer->assertUserOwnsProjectId($request->user(), $generation->project_id);

        $attempt = $generation->currentAttempt;

        return response()->json([
            'generation_id' => $generation->id,
            'project_id' => $generation->project_id,
            'request_id' => $generation->request_id,
            'status' => $generation->status,
            'attempt_status' => $attempt?->status,
            'has_sitespec' => $generation->sitespec !== null,
            'has_grapes_draft' => is_array($generation->grapes_editor_draft)
                && is_string($generation->grapes_editor_draft['html'] ?? null)
                && trim($generation->grapes_editor_draft['html']) !== '',
        ]);
    }
}