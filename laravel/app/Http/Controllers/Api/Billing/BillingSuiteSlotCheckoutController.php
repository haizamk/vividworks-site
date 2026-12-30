<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Models\BillingCatalogPrice;
use App\Models\BillingCheckoutSession;
use App\Models\BillingPriceSnapshot;
use App\Models\BillingRecurringConsent;
use App\Services\Billing\PayPal\PayPalHttpClient;
use App\Services\Billing\PayPal\PayPalPlanSyncService;
use App\Services\Commerce\CommerceEntitlementService;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BillingSuiteSlotCheckoutController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $resolver,
        CommerceEntitlementService $entitlements,
        PayPalPlanSyncService $planSync,
    ): JsonResponse {
        if ($request->boolean('recurring_consent') !== true) {
            return response()->json([
                'message' => 'Persetujuan pembayaran diperlukan.',
            ], 422);
        }

        $maxQty = max(1, (int) config('commerce.suite_slot_addon.max_quantity_per_order', 10));
        $validated = $request->validate([
            'billing_cycle' => ['required', 'in:monthly,yearly'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:'.$maxQty],
        ]);

        $cycle = (string) $validated['billing_cycle'];
        $quantity = isset($validated['quantity']) ? (int) $validated['quantity'] : 1;

        $tenant = $resolver->requireForUser($request->user());
        $entitlements->assertAllowed((string) $tenant->getKey());

        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $live = $providerKey === 'paypal_live';
        $configKey = $live ? 'paypal_live' : 'paypal_sandbox';
        $currency = (string) config('commerce.suite_slot_addon.currency', 'MYR');

        $clientId = (string) config("billing.{$configKey}.client_id", '');
        $clientSecret = (string) config("billing.{$configKey}.client_secret", '');
        if ($clientId === '' || $clientSecret === '') {
            return response()->json([
                'message' => 'Konfigurasi PayPal belum lengkap untuk add-on ini.',
            ], 503);
        }

        $http = new PayPalHttpClient($configKey);
        $returnUrl = 'https://app.gosme.my/studio/langganan?paypal=return&addon=suite-slot';
        $cancelUrl = 'https://app.gosme.my/studio/langganan?paypal=cancel&addon=suite-slot';

        if ($cycle === 'yearly') {
            $unitMyr = (float) config('commerce.suite_slot_addon.yearly_myr', 240.00);
            $totalAmount = round($unitMyr * $quantity, 2);
            $totalStr = number_format($totalAmount, 2, '.', '');

            $orderRes = $http->request('POST', '/v2/checkout/orders', [
                'intent' => 'CAPTURE',
                'purchase_units' => [[
                    'reference_id' => 'suite-slot-y-'.$quantity.'-'.$tenant->getKey(),
                    'description' => "GOSME Suite — +{$quantity} Slot Sistem Aktif (1 Tahun)",
                    'custom_id' => json_encode([
                        'kind' => 'suite_slot_addon',
                        'tenant_id' => (string) $tenant->getKey(),
                        'billing_cycle' => 'yearly',
                        'quantity' => $quantity,
                        'months' => 12,
                        'amount' => $totalStr,
                    ]),
                    'amount' => [
                        'currency_code' => $currency,
                        'value' => $totalStr,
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
                    'message' => 'PayPal gagal mencipta sesi pembayaran add-on. Sila cuba sebentar lagi.',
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
                'plan_code' => 'suite_slot',
                'billing_cycle' => 'yearly',
                'quantity' => $quantity,
                'amount' => $totalStr,
                'currency' => $currency,
            ], 201);
        }

        // Monthly recurring add-on via PayPal Billing Subscriptions API
        $unitMyr = (float) config('commerce.suite_slot_addon.monthly_myr', 29.00);
        $unitStr = number_format($unitMyr, 2, '.', '');
        $totalStr = number_format(round($unitMyr * $quantity, 2), 2, '.', '');

        $catalogRow = BillingCatalogPrice::query()
            ->where('plan_code', 'suite_slot')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', ! $live)
            ->orderByDesc('is_active')
            ->first();

        if ($catalogRow === null) {
            $catalogRow = BillingCatalogPrice::query()->create([
                'id' => (string) Str::uuid(),
                'plan_code' => 'suite_slot',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => $unitStr,
                'currency' => $currency,
                'sandbox_test_only' => ! $live,
                'is_active' => true,
            ]);
        }

        $planId = '';
        if ($catalogRow->paypal_sync_status === 'synced' && is_string($catalogRow->paypal_plan_id) && $catalogRow->paypal_plan_id !== '') {
            $planId = $catalogRow->paypal_plan_id;
        } else {
            $envPlanId = (string) config("billing.{$configKey}.plan_suite_slot_monthly_id", '');
            if ($envPlanId !== '') {
                $planId = $envPlanId;
            } else {
                $synced = $planSync->syncCatalogPrice($catalogRow);
                if ($synced->paypal_sync_status === 'synced' && is_string($synced->paypal_plan_id) && $synced->paypal_plan_id !== '') {
                    $planId = $synced->paypal_plan_id;
                }
            }
        }

        if ($planId === '') {
            return response()->json([
                'message' => 'Pelan bulanan Slot Sistem Aktif belum diselaraskan dengan PayPal. Sila cuba pelan tahunan (RM240/thn) atau hubungi sokongan.',
            ], 503);
        }

        $user = $request->user();
        $consentVersionKey = $live
            ? 'billing.consent.suite_slot_monthly_live_text_version'
            : 'billing.consent.suite_slot_monthly_text_version';

        return DB::transaction(function () use ($user, $tenant, $catalogRow, $planId, $quantity, $unitStr, $totalStr, $currency, $providerKey, $live, $http, $returnUrl, $cancelUrl, $consentVersionKey): JsonResponse {
            $now = now();

            $snapshot = BillingPriceSnapshot::create([
                'plan_code' => 'suite_slot',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => $totalStr,
                'currency' => $currency,
                'catalog_version' => (string) $catalogRow->getKey(),
                'sandbox_test_only' => ! $live,
                'created_at' => $now,
            ]);

            $consent = BillingRecurringConsent::create([
                'user_id' => $user->id,
                'tenant_id' => $tenant->id,
                'plan_code' => 'suite_slot',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => $totalStr,
                'currency' => $currency,
                'consent_text_version' => (string) config($consentVersionKey, '2026-12-30-suite-slot-live-v1'),
                'accepted_at' => $now,
            ]);

            $session = BillingCheckoutSession::create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'billing_price_snapshot_id' => $snapshot->id,
                'billing_recurring_consent_id' => $consent->id,
                'plan_code' => 'suite_slot',
                'payment_provider' => $providerKey,
                'status' => 'created',
                'expires_at' => $now->copy()->addHours(3),
            ]);

            $subRes = $http->request('POST', '/v1/billing/subscriptions', [
                'plan_id' => $planId,
                'quantity' => (string) $quantity,
                'custom_id' => json_encode([
                    'kind' => 'suite_slot_addon',
                    'tenant_id' => (string) $tenant->getKey(),
                    'quantity' => $quantity,
                    'amount' => $unitStr,
                    'billing_cycle' => 'monthly',
                ]),
                'application_context' => [
                    'brand_name' => 'GOSME',
                    'return_url' => $returnUrl,
                    'cancel_url' => $cancelUrl,
                    'user_action' => 'SUBSCRIBE_NOW',
                ],
            ]);

            if (($subRes['status'] ?? 500) >= 400 || ! is_array($subRes['json'] ?? null)) {
                abort(response()->json([
                    'message' => 'PayPal gagal mencipta langganan add-on bulanan. Sila cuba sebentar lagi.',
                ], 502));
            }

            $subData = $subRes['json'];
            $subId = (string) ($subData['id'] ?? '');
            $approveUrl = null;
            foreach (($subData['links'] ?? []) as $link) {
                if (($link['rel'] ?? '') === 'approve' && ! empty($link['href'])) {
                    $approveUrl = (string) $link['href'];
                    break;
                }
            }

            if ($subId === '' || $approveUrl === null) {
                abort(response()->json([
                    'message' => 'Pautan kelulusan PayPal tidak ditemui.',
                ], 502));
            }

            $session->update([
                'status' => 'approval_pending',
                'provider_subscription_id' => $subId,
                'approve_url' => $approveUrl,
            ]);

            return response()->json([
                'session_id' => $session->id,
                'status' => 'approval_pending',
                'approve_url' => $approveUrl,
                'plan_code' => 'suite_slot',
                'billing_cycle' => 'monthly',
                'quantity' => $quantity,
                'amount' => $totalStr,
                'currency' => $currency,
            ], 201);
        });
    }
}
