<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Http\JsonResponse;

class BillingGrowMonthlyConsentController extends Controller
{
    public function __invoke(BillingCatalogService $catalog): JsonResponse
    {
        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $live = $providerKey === 'paypal_live';
        $price = $live
            ? $catalog->liveGrowMonthlyPrice()
            : $catalog->sandboxGrowMonthlyPrice();

        return response()->json([
            'plan_code' => 'grow',
            'interval_unit' => $price['interval_unit'],
            'interval_count' => $price['interval_count'],
            'amount' => $price['amount'],
            'currency' => $price['currency'],
            'sandbox_test_only' => ! $live,
            'consent_text_version' => $live
                ? (string) config('billing.consent.grow_monthly_live_text_version')
                : (string) config('billing.consent.grow_monthly_text_version'),
            'consent_text' => $live
                ? (string) config('billing.consent.grow_monthly_live_text')
                : (string) config('billing.consent.grow_monthly_text'),
        ]);
    }
}