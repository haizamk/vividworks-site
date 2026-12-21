<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\Promotion;
use App\Services\Billing\BillingCheckoutService;
use App\Services\Billing\PayPal\PayPalHttpClient;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class BillingGrowMonthlyCheckoutController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $resolver,
        BillingCheckoutService $checkout,
    ): JsonResponse {
        if ($request->boolean('recurring_consent') !== true) {
            return response()->json([
                'message' => 'Persetujuan pembayaran diperlukan.',
            ], 422);
        }

        $cycle = strtolower((string) $request->input('billing_cycle', 'monthly'));
        if (! in_array($cycle, ['monthly', 'yearly', 'biennial', 'triennial'], true)) {
            $cycle = 'monthly';
        }

        $tenant = $resolver->requireForUser($request->user());

        // Monthly keeps existing PayPal Live recurring subscription flow
        if ($cycle === 'monthly') {
            $result = $checkout->startGrowMonthly($request->user(), $tenant);

            return response()->json($result, 201);
        }

        // Lumpsum 1y / 2y / 3y uses PayPal Checkout Orders API with exact term amount
        $terms = [
            'yearly' => ['amount' => '500.00', 'months' => 12, 'desc' => 'GOSME Grow — 1 Tahun (12 bulan)'],
            'biennial' => ['amount' => '900.00', 'months' => 24, 'desc' => 'GOSME Grow — 2 Tahun (24 bulan)'],
            'triennial' => ['amount' => '1100.00', 'months' => 36, 'desc' => 'GOSME Grow — 3 Tahun (36 bulan)'],
        ];
        $term = $terms[$cycle];
        $baseAmount = (float) $term['amount'];
        $finalAmount = $baseAmount;
        $appliedPromo = null;

        $promoCode = strtoupper(trim((string) $request->input('promo_code', '')));
        if ($promoCode !== '') {
            $now = now();
            $promo = Promotion::query()
                ->whereRaw('UPPER(code) = ?', [$promoCode])
                ->where('is_active', true)
                ->where(function ($q) use ($now): void {
                    $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
                })
                ->where(function ($q) use ($now): void {
                    $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now);
                })
                ->first();

            if (! $promo) {
                return response()->json(['message' => 'Kod promosi tidak sah atau telah tamat tempoh.'], 422);
            }
            if ($promo->max_redemptions !== null && $promo->redemptions_count >= $promo->max_redemptions) {
                return response()->json(['message' => 'Had penebusan kod promosi ini telah penuh.'], 422);
            }
            if ($promo->plan_code !== null && strtolower($promo->plan_code) !== 'grow') {
                return response()->json(['message' => 'Kod promosi ini tidak sah untuk Pelan Grow.'], 422);
            }

            if ($promo->discount_type === 'percent') {
                $finalAmount = $baseAmount * (1 - ($promo->discount_value / 100));
            } else {
                $finalAmount = $baseAmount - $promo->discount_value;
            }
            $finalAmount = max(1.00, round($finalAmount, 2));
            $appliedPromo = $promo->code;
        }

        $finalAmountStr = number_format($finalAmount, 2, '.', '');

        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $live = $providerKey === 'paypal_live';
        $baseUrl = $live ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
        $clientId = (string) config($live ? 'billing.paypal_live.client_id' : 'billing.paypal_sandbox.client_id', '');
        $clientSecret = (string) config($live ? 'billing.paypal_live.client_secret' : 'billing.paypal_sandbox.client_secret', '');

        if ($clientId === '' || $clientSecret === '') {
            return response()->json([
                'message' => 'Konfigurasi PayPal belum lengkap untuk kitaran ini.',
            ], 503);
        }

        $configKey = $live ? 'paypal_live' : 'paypal_sandbox';
        $http = new PayPalHttpClient($configKey);
        $returnUrl = rtrim((string) config('billing.return_url', 'https://app.gosme.my/studio/langganan?paypal=return'), '/');
        $cancelUrl = rtrim((string) config('billing.cancel_url', 'https://app.gosme.my/studio/langganan?paypal=cancel'), '/');

        $orderRes = $http->request('POST', '/v2/checkout/orders', [
            'intent' => 'CAPTURE',
            'purchase_units' => [[
                'reference_id' => 'grow-' . $cycle . '-' . $tenant->getKey(),
                'description' => $term['desc'],
                'custom_id' => json_encode([
                    'tenant_id' => (string) $tenant->getKey(),
                    'plan_code' => 'grow',
                    'billing_cycle' => $cycle,
                    'months' => $term['months'],
                    'promo_code' => $appliedPromo,
                ]),
                'amount' => [
                    'currency_code' => 'MYR',
                    'value' => $finalAmountStr,
                ],
            ]],
            'application_context' => [
                'brand_name' => 'GOSME',
                'return_url' => $returnUrl,
                'cancel_url' => $cancelUrl,
                'user_action' => 'PAY_NOW',
            ],
        ]);

        if (($orderRes['status'] ?? 500) >= 400 || ! is_array($orderRes['json'] ?? null)) {
            return response()->json([
                'message' => 'PayPal gagal mencipta sesi pembayaran. Sila cuba sebentar lagi.',
            ], 502);
        }

        $order = $orderRes['json'];

        $approveUrl = null;
        foreach (($order['links'] ?? []) as $link) {
            if (($link['rel'] ?? '') === 'approve' && ! empty($link['href'])) {
                $approveUrl = (string) $link['href'];
                break;
            }
        }

        return response()->json([
            'session_id' => (string) ($order['id'] ?? Str::uuid()),
            'status' => (string) ($order['status'] ?? 'CREATED'),
            'approve_url' => $approveUrl,
            'plan_code' => 'grow',
            'billing_cycle' => $cycle,
            'promo_code' => $appliedPromo,
            'amount' => $finalAmountStr,
            'currency' => 'MYR',
        ], 201);
    }
}
