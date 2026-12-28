<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\AiRouting;

use App\Http\Controllers\Controller;
use App\Services\AiRouting\AiCallbackProcessor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AiRoutingCallbackController extends Controller
{
    public function __invoke(Request $request, AiCallbackProcessor $processor): JsonResponse
    {
        $payload = $request->json()->all();
        $result = $processor->handle($payload);

        if (! $result['ok']) {
            $status = ($result['status'] ?? '') === 'job_not_found' ? 404 : 422;

            return response()->json($result, $status);
        }

        return response()->json($result, 200);
    }
}
