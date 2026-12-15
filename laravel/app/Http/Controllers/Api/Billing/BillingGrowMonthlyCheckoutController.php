<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\BillingCheckoutService;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingGrowMonthlyCheckoutController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $resolver,
        BillingCheckoutService $checkout,
    ): JsonResponse {
        if ($request->boolean('recurring_consent') !== true) {
            return response()->json([
                'message' => 'Persetujuan langganan berulang diperlukan.',
            ], 422);
        }

        $tenant = $resolver->requireForUser($request->user());
        $result = $checkout->startGrowMonthly($request->user(), $tenant);

        return response()->json($result, 201);
    }
}