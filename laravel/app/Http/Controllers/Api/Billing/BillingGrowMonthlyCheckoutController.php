<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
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

        $http = new PayPalHttpClient($baseUrl, $clientId, $clientSecret);
        $returnUrl = rtrim((string) config('billing.return_url', 'https://app.gosme.my/studio/langganan?paypal=return'), '/');
        $cancelUrl = rtrim((string) config('billing.cancel_url', 'https://app.gosme.my/studio/langganan?paypal=cancel'), '/');

        $order = $http->post('/v2/checkout/orders', [
            'intent' => 'CAPTURE',
            'purchase_units' => [[
                'reference_id' => 'grow-' . $cycle . '-' . $tenant->getKey(),
                'description' => $term['desc'],
                'custom_id' => json_encode([
                    'tenant_id' => (string) $tenant->getKey(),
                    'plan_code' => 'grow',
                    'billing_cycle' => $cycle,
                    'months' => $term['months'],
                ]),
                'amount' => [
                    'currency_code' => 'MYR',
                    'value' => $term['amount'],
                ],
            ]],
            'application_context' => [
                'brand_name' => 'GOSME',
                'return_url' => $returnUrl,
                'cancel_url' => $cancelUrl,
                'user_action' => 'PAY_NOW',
            ],
        ]);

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
            'amount' => $term['amount'],
            'currency' => 'MYR',
        ], 201);
    }
}
