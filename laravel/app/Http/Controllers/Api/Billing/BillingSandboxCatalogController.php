<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class BillingSandboxCatalogController extends Controller
{
    public function upsertGrowMonthly(Request $request, BillingCatalogService $catalog): JsonResponse
    {
        if ($response = self::ensureOwnerCatalogBearer($request)) {
            return $response;
        }

        $validated = $request->validate([
            'amount' => ['required', 'regex:/^\d+(\.\d{1,2})?$/'],
            'currency' => ['required', 'string', 'size:3'],
        ]);

        $row = $catalog->upsertSandboxGrowMonthly(
            (string) $validated['amount'],
            (string) $validated['currency'],
        );

        return response()->json([
            'id' => $row->id,
            'plan_code' => $row->plan_code,
            'amount' => (string) $row->amount,
            'currency' => $row->currency,
            'sandbox_test_only' => true,
        ]);
    }

    private static function ensureOwnerCatalogBearer(Request $request): ?JsonResponse
    {
        $expected = (string) env('ADMIN_TOKEN', ''); // pragma: allowlist secret

        if ($expected === '') {
            return response()->json(['message' => 'Tidak dijumpai.'], 404);
        }

        $header = $request->headers->get('Authorization');
        $header = is_string($header) ? $header : '';
        $token = str_starts_with($header, 'Bearer ') ? substr($header, 7) : '';

        if (! hash_equals($expected, $token)) {
            return response()->json(['message' => 'Tidak dibenarkan.'], 401);
        }

        return null;
    }
}