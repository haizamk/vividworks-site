<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingGrowMonthlyConsentController extends Controller
{
    public function __invoke(Request $request, BillingCatalogService $catalog): JsonResponse
    {
        $cycle = strtolower((string) $request->query('billing_cycle', 'monthly'));
        if (! in_array($cycle, ['monthly', 'yearly', 'biennial', 'triennial'], true)) {
            $cycle = 'monthly';
        }

        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $live = $providerKey === 'paypal_live';

        if ($cycle === 'monthly') {
            $price = $live
                ? $catalog->liveGrowMonthlyPrice()
                : $catalog->sandboxGrowMonthlyPrice();

            return response()->json([
                'plan_code' => 'grow',
                'billing_cycle' => 'monthly',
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

        $terms = [
            'yearly' => ['amount' => '500.00', 'months' => 12, 'label' => '1 tahun (12 bulan)'],
            'biennial' => ['amount' => '900.00', 'months' => 24, 'label' => '2 tahun (24 bulan)'],
            'triennial' => ['amount' => '1100.00', 'months' => 36, 'label' => '3 tahun (36 bulan)'],
        ];
        $term = $terms[$cycle];

        return response()->json([
            'plan_code' => 'grow',
            'billing_cycle' => $cycle,
            'interval_unit' => 'MONTH',
            'interval_count' => $term['months'],
            'amount' => $term['amount'],
            'currency' => 'MYR',
            'sandbox_test_only' => ! $live,
            'consent_text_version' => "grow-{$cycle}-v1",
            'consent_text' => "Saya bersetuju dengan bayaran lumpsum RM{$term['amount']} (MYR) untuk Pelan Grow selama {$term['label']} melalui PayPal.",
        ]);
    }
}
