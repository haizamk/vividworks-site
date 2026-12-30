<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingSuiteSlotConsentController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $cycle = strtolower(trim((string) $request->query('billing_cycle', 'yearly')));
        if (! in_array($cycle, ['monthly', 'yearly'], true)) {
            $cycle = 'yearly';
        }

        $maxQty = max(1, (int) config('commerce.suite_slot_addon.max_quantity_per_order', 10));
        $quantity = max(1, min($maxQty, (int) $request->query('quantity', 1)));

        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $live = $providerKey === 'paypal_live';

        $unitMyr = $cycle === 'yearly'
            ? (float) config('commerce.suite_slot_addon.yearly_myr', 240.00)
            : (float) config('commerce.suite_slot_addon.monthly_myr', 29.00);
        $totalMyr = round($unitMyr * $quantity, 2);
        $unitStr = number_format($unitMyr, 2, '.', '');
        $totalStr = number_format($totalMyr, 2, '.', '');

        if ($cycle === 'yearly') {
            $consentText = "Saya bersetuju dengan bayaran lumpsum RM{$totalStr} (MYR) untuk +{$quantity} Slot Sistem Aktif GOSME Suite selama 1 tahun (12 bulan, RM{$unitStr}/slot/tahun) melalui PayPal. Langganan utama GOSME Suite (Pro) saya tidak terjejas.";
            $version = (string) config('billing.consent.suite_slot_yearly_text_version', '2026-12-30-suite-slot-yearly-v1');
            $intervalUnit = 'YEAR';
            $intervalCount = 1;
        } else {
            $baseText = $live
                ? (string) config('billing.consent.suite_slot_monthly_live_text')
                : (string) config('billing.consent.suite_slot_monthly_text');
            $consentText = "{$baseText}\n\nRingkasan: +{$quantity} Slot Sistem Aktif × RM{$unitStr} = RM{$totalStr}/bulan.";
            $version = $live
                ? (string) config('billing.consent.suite_slot_monthly_live_text_version', '2026-12-30-suite-slot-live-v1')
                : (string) config('billing.consent.suite_slot_monthly_text_version', '2026-12-30-suite-slot-sandbox-v1');
            $intervalUnit = 'MONTH';
            $intervalCount = 1;
        }

        return response()->json([
            'plan_code' => 'suite_slot',
            'billing_cycle' => $cycle,
            'quantity' => $quantity,
            'interval_unit' => $intervalUnit,
            'interval_count' => $intervalCount,
            'unit_amount' => $unitStr,
            'amount' => $totalStr,
            'currency' => (string) config('commerce.suite_slot_addon.currency', 'MYR'),
            'sandbox_test_only' => ! $live,
            'consent_text_version' => $version,
            'consent_text' => $consentText,
        ]);
    }
}
