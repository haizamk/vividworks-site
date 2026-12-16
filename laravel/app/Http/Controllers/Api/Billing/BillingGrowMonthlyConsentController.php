<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Http\JsonResponse;

class BillingGrowMonthlyConsentController extends Controller
{
    public function __invoke(BillingCatalogService $catalog): JsonResponse
    {
        $price = $catalog->sandboxGrowMonthlyPrice();

        return response()->json([
            'plan_code' => 'grow',
            'interval_unit' => $price['interval_unit'],
            'interval_count' => $price['interval_count'],
            'amount' => $price['amount'],
            'currency' => $price['currency'],
            'sandbox_test_only' => true,
            'consent_text_version' => (string) config('billing.consent.grow_monthly_text_version'),
            'consent_text' => (string) config('billing.consent.grow_monthly_text'),
        ]);
    }
}