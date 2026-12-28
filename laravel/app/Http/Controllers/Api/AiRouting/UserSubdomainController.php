<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\AiRouting;

use App\Http\Controllers\Controller;
use App\Services\AiRouting\SubdomainValidator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserSubdomainController extends Controller
{
    public function validateSubdomain(Request $request, SubdomainValidator $validator): JsonResponse
    {
        $validated = $request->validate([
            'subdomain' => ['required', 'string', 'max:63'],
        ]);

        $result = $validator->check($request->user(), $validated['subdomain']);

        return response()->json($result, $result['valid'] ? 200 : 422);
    }
}
