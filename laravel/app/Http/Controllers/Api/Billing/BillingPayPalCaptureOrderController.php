<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\PayPal\PayPalHttpClient;
use App\Services\Billing\SubscriptionActivationService;
use App\Services\Commerce\SuiteSlotService;
use App\Support\Identity\PersonalTenantResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BillingPayPalCaptureOrderController extends Controller
{
    public function __invoke(
        Request $request,
        PersonalTenantResolver $resolver,
        SubscriptionActivationService $activation,
        SuiteSlotService $suiteSlots,
    ): JsonResponse {
        $validated = $request->validate([
            'order_id' => ['required', 'string', 'max:64', 'regex:/^[A-Za-z0-9_-]+$/'],
        ]);

        $tenant = $resolver->requireForUser($request->user());
        $orderId = (string) $validated['order_id'];

        $providerKey = (string) config('billing.default_provider', 'paypal_sandbox');
        $configKey = $providerKey === 'paypal_live' ? 'paypal_live' : 'paypal_sandbox';
        $http = new PayPalHttpClient($configKey);

        $captureRes = $http->request('POST', "/v2/checkout/orders/{$orderId}/capture", []);
        $orderData = is_array($captureRes['json'] ?? null) ? $captureRes['json'] : null;

        // If already captured, fetch order details to verify status idempotently.
        if (($captureRes['status'] ?? 500) >= 400) {
            $issue = (string) ($orderData['details'][0]['issue'] ?? '');
            if ($issue === 'ORDER_ALREADY_CAPTURED') {
                $getRes = $http->request('GET', "/v2/checkout/orders/{$orderId}");
                if (($getRes['status'] ?? 500) >= 400 || ! is_array($getRes['json'] ?? null)) {
                    return response()->json([
                        'message' => 'Gagal mengesahkan status pesanan PayPal.',
                    ], 502);
                }
                $orderData = $getRes['json'];
            } else {
                return response()->json([
                    'message' => 'Pembayaran PayPal gagal disahkan. Sila cuba semula atau hubungi sokongan.',
                ], 502);
            }
        }

        $status = strtoupper((string) ($orderData['status'] ?? ''));
        if ($status !== 'COMPLETED') {
            return response()->json([
                'ok' => false,
                'status' => $status,
                'message' => 'Pembayaran PayPal belum selesai disahkan.',
            ], 422);
        }

        $customIdRaw = $orderData['purchase_units'][0]['custom_id']
            ?? $orderData['purchase_units'][0]['payments']['captures'][0]['custom_id']
            ?? null;

        $meta = is_string($customIdRaw) ? json_decode($customIdRaw, true) : null;
        if (! is_array($meta)) {
            return response()->json([
                'message' => 'Maklumat rujukan pesanan PayPal tidak lengkap.',
            ], 422);
        }

        $orderTenantId = isset($meta['tenant_id']) && is_string($meta['tenant_id']) ? $meta['tenant_id'] : '';
        if ($orderTenantId !== (string) $tenant->getKey()) {
            return response()->json([
                'message' => 'Pesanan PayPal ini tidak tergolong dalam akaun anda.',
            ], 403);
        }

        if (($meta['kind'] ?? null) === 'suite_slot_addon') {
            $quantity = isset($meta['quantity']) && is_numeric($meta['quantity']) ? max(1, (int) $meta['quantity']) : 1;
            $months = isset($meta['months']) && is_numeric($meta['months']) ? max(1, (int) $meta['months']) : 12;
            $cycle = isset($meta['billing_cycle']) && is_string($meta['billing_cycle']) ? $meta['billing_cycle'] : 'yearly';
            $amount = isset($meta['amount']) && is_numeric($meta['amount']) ? (float) $meta['amount'] : (240.00 * $quantity);

            $addon = $suiteSlots->activateAddon(
                $tenant,
                $quantity,
                $cycle,
                $amount,
                $providerKey,
                $orderId,
                $months,
                (string) $request->user()->getKey(),
                'PayPal Order Capture add-on Slot Sistem Aktif',
            );

            return response()->json([
                'ok' => true,
                'kind' => 'suite_slot_addon',
                'plan_code' => 'suite_slot',
                'quantity' => (int) $addon->quantity,
                'status' => $addon->status,
                'ends_at' => $addon->expires_at?->toIso8601String(),
                'suite_slots' => $suiteSlots->summaryForTenant((string) $tenant->getKey()),
            ]);
        }

        $planCode = isset($meta['plan_code']) && is_string($meta['plan_code']) ? $meta['plan_code'] : 'grow';
        $months = isset($meta['months']) && is_numeric($meta['months']) ? (int) $meta['months'] : 12;

        $subscription = $activation->activateFromOrderCapture(
            $tenant,
            $planCode,
            $months,
            $providerKey,
            $orderId,
        );

        return response()->json([
            'ok' => true,
            'plan_code' => $subscription->plan_code,
            'status' => $subscription->status,
            'ends_at' => $subscription->ends_at?->toIso8601String(),
        ]);
    }
}
