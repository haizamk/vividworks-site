<?php

namespace App\Http\Controllers\Api\Commerce;

use App\Http\Controllers\Controller;
use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceStore;
use App\Services\Commerce\CommerceOrderService;
use App\Services\Commerce\CommercePaymentGatewayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommerceWebhookController extends Controller
{
    public function toyyibpay(
        Request $request,
        string $storeId,
        CommercePaymentGatewayService $gateway,
        CommerceOrderService $orders,
    ): JsonResponse {
        $store = CommerceStore::query()->find($storeId);
        if ($store === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyToyyibPayCallback($store, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 400);
        }

        $order = $this->findOrder($store, $verification['reference'], $verification['order_number']);
        if ($order !== null && $verification['paid']) {
            $orders->markOrderPaid($order, $verification['reference']);
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    public function billplz(
        Request $request,
        string $storeId,
        CommercePaymentGatewayService $gateway,
        CommerceOrderService $orders,
    ): JsonResponse {
        $store = CommerceStore::query()->find($storeId);
        if ($store === null) {
            return response()->json(['received' => false], 404);
        }

        $verification = $gateway->verifyBillplzCallback($store, $request->all());
        if (! $verification['verified']) {
            return response()->json(['received' => false], 401);
        }

        $order = $this->findOrder($store, $verification['reference'], (string) $request->input('reference_1', ''));
        if ($order !== null && $verification['paid']) {
            $orders->markOrderPaid($order, $verification['reference']);
        }

        return response()->json(['received' => true, 'paid' => $verification['paid']]);
    }

    private function findOrder(CommerceStore $store, ?string $reference, ?string $orderNumber): ?CommerceOrder
    {
        if ($reference !== null && $reference !== '') {
            $found = CommerceOrder::query()
                ->where('store_id', $store->id)
                ->where('payment_reference', $reference)
                ->first();
            if ($found !== null) {
                return $found;
            }
        }

        if ($orderNumber !== null && $orderNumber !== '') {
            return CommerceOrder::query()
                ->where('store_id', $store->id)
                ->where('order_number', $orderNumber)
                ->first();
        }

        return null;
    }
}
