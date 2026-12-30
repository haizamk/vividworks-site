<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\BillingCatalogPrice;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingProMonthlyConsentController extends Controller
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
                ? $catalog->liveProMonthlyPrice()
                : $catalog->sandboxProMonthlyPrice();

            return response()->json([
                'plan_code' => 'pro',
                'billing_cycle' => 'monthly',
                'interval_unit' => $price['interval_unit'],
                'interval_count' => $price['interval_count'],
                'amount' => $price['amount'],
                'currency' => $price['currency'],
                'sandbox_test_only' => ! $live,
                'consent_text_version' => $live
                    ? (string) config('billing.consent.pro_monthly_live_text_version')
                    : (string) config('billing.consent.pro_monthly_text_version'),
                'consent_text' => $live
                    ? (string) config('billing.consent.pro_monthly_live_text')
                    : (string) config('billing.consent.pro_monthly_text'),
            ]);
        }

        $terms = [
            'yearly' => ['default_amount' => '1000.00', 'years' => 1, 'months' => 12, 'label' => '1 tahun (12 bulan)'],
            'biennial' => ['default_amount' => '1900.00', 'years' => 2, 'months' => 24, 'label' => '2 tahun (24 bulan)'],
            'triennial' => ['default_amount' => '2300.00', 'years' => 3, 'months' => 36, 'label' => '3 tahun (36 bulan)'],
        ];
        $term = $terms[$cycle];

        $catalogAmount = BillingCatalogPrice::query()
            ->where('plan_code', 'pro')
            ->where('interval_unit', 'YEAR')
            ->where('interval_count', $term['years'])
            ->where('sandbox_test_only', ! $live)
            ->value('amount');

        $amount = is_numeric($catalogAmount)
            ? number_format((float) $catalogAmount, 2, '.', '')
            : $term['default_amount'];

        return response()->json([
            'plan_code' => 'pro',
            'billing_cycle' => $cycle,
            'interval_unit' => 'MONTH',
            'interval_count' => $term['months'],
            'amount' => $amount,
            'currency' => 'MYR',
            'sandbox_test_only' => ! $live,
            'consent_text_version' => "pro-{$cycle}-v1",
            'consent_text' => "Saya bersetuju dengan bayaran lumpsum RM{$amount} (MYR) untuk GOSME Suite (Pro) selama {$term['label']} melalui PayPal. Saya menerima akses penuh kepada semua modul GOSME Suite selepas pengesahan pembayaran.",
        ]);
    }
}
