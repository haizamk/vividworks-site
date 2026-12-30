<?php

namespace App\Services\Commerce;

use App\Models\Commerce\CommerceCustomer;
use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceOrderItem;
use App\Models\Commerce\CommerceProduct;
use App\Models\Commerce\CommerceStore;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class CommerceOrderService
{
    public function __construct(
        private CommercePricingService $pricing,
        private CommercePaymentGatewayService $gateway,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     * @return array{order: CommerceOrder, whatsapp_url: ?string, payment_url: ?string}
     */
    public function placePublicOrder(
        CommerceStore $store,
        array $payload,
        string $siteBaseUrl,
    ): array {
        $requestedItems = is_array($payload['items'] ?? null) ? $payload['items'] : [];
        if ($requestedItems === []) {
            throw ValidationException::withMessages(['items' => ['Troli kosong. Sila pilih sekurang-kurangnya satu produk.']]);
        }

        $shippingMethod = (string) ($payload['shipping_method'] ?? 'west_my');
        $paymentMethod = (string) ($payload['payment_method'] ?? 'whatsapp');

        if ($shippingMethod === 'cod' && ! $store->cod_enabled) {
            throw ValidationException::withMessages(['shipping_method' => ['Pilihan COD tidak diaktifkan oleh kedai ini.']]);
        }
        if ($shippingMethod === 'pickup' && ! $store->pickup_enabled) {
            throw ValidationException::withMessages(['shipping_method' => ['Pilihan Ambil Sendiri tidak diaktifkan oleh kedai ini.']]);
        }
        if ($paymentMethod === 'whatsapp' && ! $store->whatsapp_order_enabled) {
            throw ValidationException::withMessages(['payment_method' => ['Tempahan melalui WhatsApp tidak diaktifkan.']]);
        }
        if (in_array($paymentMethod, ['toyyibpay', 'billplz'], true)) {
            if (! $store->online_payment_enabled || $store->payment_provider !== $paymentMethod || ! $store->hasPaymentCredentials()) {
                throw ValidationException::withMessages(['payment_method' => ['Pembayaran online belum sedia untuk kedai ini.']]);
            }
        }

        /** @var array{order: CommerceOrder, items: list<array{product_name: string, variant_label: ?string, quantity: int, line_total_sen: int}>} $created */
        $created = DB::transaction(function () use ($store, $payload, $requestedItems, $shippingMethod, $paymentMethod): array {
            $subtotalSen = 0;
            $orderItemRows = [];

            foreach ($requestedItems as $line) {
                $productId = (string) ($line['product_id'] ?? '');
                $qty = max(1, min(999, (int) ($line['quantity'] ?? 1)));
                $variantLabel = isset($line['variant_label']) && trim((string) $line['variant_label']) !== ''
                    ? mb_substr(trim((string) $line['variant_label']), 0, 120)
                    : null;

                /** @var CommerceProduct|null $product */
                $product = CommerceProduct::query()
                    ->where('store_id', $store->id)
                    ->where('is_active', true)
                    ->whereKey($productId)
                    ->lockForUpdate()
                    ->first();

                if ($product === null) {
                    throw ValidationException::withMessages(['items' => ['Satu atau lebih produk tidak lagi tersedia.']]);
                }

                if ($product->track_stock) {
                    if ($product->stock_qty === null || $product->stock_qty < $qty) {
                        throw ValidationException::withMessages(['items' => ["Stok tidak mencukupi untuk {$product->name}."]]);
                    }
                    $product->decrement('stock_qty', $qty);
                }

                $unitPrice = (int) $product->price_sen;
                if ($variantLabel !== null && is_array($product->variants)) {
                    foreach ($product->variants as $variant) {
                        if (is_array($variant) && ($variant['label'] ?? null) === $variantLabel && isset($variant['price_sen'])) {
                            $unitPrice = max(0, (int) $variant['price_sen']);
                            break;
                        }
                    }
                }

                $lineTotal = $unitPrice * $qty;
                $subtotalSen += $lineTotal;

                $orderItemRows[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name,
                    'variant_label' => $variantLabel,
                    'sku' => $product->sku,
                    'image_url' => $product->image_url,
                    'unit_price_sen' => $unitPrice,
                    'quantity' => $qty,
                    'line_total_sen' => $lineTotal,
                ];
            }

            $couponCode = null;
            $discountSen = 0;
            $rawCoupon = trim((string) ($payload['coupon_code'] ?? ''));
            if ($rawCoupon !== '') {
                $eval = $this->pricing->evaluateCoupon($store, $rawCoupon, $subtotalSen);
                if (! $eval['valid'] || $eval['coupon'] === null) {
                    throw ValidationException::withMessages(['coupon_code' => [$eval['message'] ?? 'Kupon tidak sah.']]);
                }
                $couponCode = $eval['coupon']->code;
                $discountSen = $eval['discount_sen'];
                $eval['coupon']->increment('used_count');
            }

            $subtotalAfterDiscount = max(0, $subtotalSen - $discountSen);
            $shippingSen = $this->pricing->calculateShippingSen($store, $shippingMethod, $subtotalAfterDiscount);
            $totalSen = $subtotalAfterDiscount + $shippingSen;

            $phone = preg_replace('/[^\d+]/', '', trim((string) ($payload['customer_phone'] ?? ''))) ?: '';
            $region = $shippingMethod === 'east_my' ? 'east_my' : 'west_my';

            $customer = CommerceCustomer::query()->firstOrNew([
                'store_id' => $store->id,
                'phone' => $phone,
            ]);
            $customer->name = trim((string) ($payload['customer_name'] ?? ''));
            if (filled($payload['customer_email'] ?? null)) {
                $customer->email = trim((string) $payload['customer_email']);
            }
            if (filled($payload['shipping_address'] ?? null)) {
                $customer->default_address = trim((string) $payload['shipping_address']);
            }
            $customer->region = $region;
            $customer->orders_count = (int) $customer->orders_count + 1;
            $customer->total_spent_sen = (int) $customer->total_spent_sen + $totalSen;
            $customer->last_order_at = now();
            $customer->save();

            $order = CommerceOrder::create([
                'store_id' => $store->id,
                'customer_id' => $customer->id,
                'order_number' => $this->generateOrderNumber(),
                'tracking_token' => bin2hex(random_bytes(16)),
                'status' => 'pending_payment',
                'payment_method' => $paymentMethod,
                'payment_status' => 'unpaid',
                'shipping_method' => $shippingMethod,
                'customer_name' => $customer->name,
                'customer_phone' => $phone,
                'customer_email' => filled($payload['customer_email'] ?? null) ? trim((string) $payload['customer_email']) : null,
                'shipping_address' => filled($payload['shipping_address'] ?? null) ? trim((string) $payload['shipping_address']) : null,
                'notes' => filled($payload['notes'] ?? null) ? trim((string) $payload['notes']) : null,
                'coupon_code' => $couponCode,
                'subtotal_sen' => $subtotalSen,
                'discount_sen' => $discountSen,
                'shipping_sen' => $shippingSen,
                'total_sen' => $totalSen,
            ]);

            foreach ($orderItemRows as $row) {
                CommerceOrderItem::create(['order_id' => $order->id] + $row);
            }

            return ['order' => $order, 'items' => $orderItemRows];
        });

        $order = $created['order']->load('items');
        $trackingUrl = rtrim($siteBaseUrl, '/').'/order?token='.$order->tracking_token;
        $whatsappUrl = null;
        $paymentUrl = null;

        if ($paymentMethod === 'whatsapp' || $paymentMethod === 'cod') {
            $whatsappUrl = $this->pricing->buildWhatsAppOrderUrl($store, $order, $created['items'], $trackingUrl);
        } elseif (in_array($paymentMethod, ['toyyibpay', 'billplz'], true)) {
            $payment = $this->createGatewayRedirect($store, $order, $trackingUrl);
            $order->payment_reference = $payment['reference'];
            $order->payment_url = $payment['payment_url'];
            $order->save();
            $paymentUrl = $payment['payment_url'];
        }

        return [
            'order' => $order,
            'whatsapp_url' => $whatsappUrl,
            'payment_url' => $paymentUrl,
        ];
    }

    /**
     * @return array{reference: string, payment_url: string}
     */
    public function retryPayment(CommerceStore $store, CommerceOrder $order, string $siteBaseUrl): array
    {
        if ($order->payment_status === 'paid') {
            throw ValidationException::withMessages(['order' => ['Pesanan ini telah pun dibayar.']]);
        }
        if (! $store->online_payment_enabled || ! $store->hasPaymentCredentials()) {
            throw ValidationException::withMessages(['payment' => ['Gerbang pembayaran online tidak aktif buat masa ini.']]);
        }

        $trackingUrl = rtrim($siteBaseUrl, '/').'/order?token='.$order->tracking_token;
        $payment = $this->createGatewayRedirect($store, $order, $trackingUrl);
        $order->payment_method = (string) $store->payment_provider;
        $order->payment_reference = $payment['reference'];
        $order->payment_url = $payment['payment_url'];
        $order->payment_status = 'unpaid';
        $order->save();

        return $payment;
    }

    public function markOrderPaid(CommerceOrder $order, ?string $reference = null): CommerceOrder
    {
        if ($order->payment_status === 'paid') {
            return $order;
        }

        $order->payment_status = 'paid';
        if ($order->status === 'pending_payment') {
            $order->status = 'paid';
        }
        if ($reference !== null && $reference !== '') {
            $order->payment_reference = $reference;
        }
        $order->paid_at = now();
        $order->save();

        return $order;
    }

    /**
     * @return array{reference: string, payment_url: string}
     */
    private function createGatewayRedirect(CommerceStore $store, CommerceOrder $order, string $trackingUrl): array
    {
        $callbackUrl = url("/api/webhooks/commerce/{$store->payment_provider}/{$store->id}");

        return $this->gateway->createPayment($store, $order, $trackingUrl, $callbackUrl);
    }

    private function generateOrderNumber(): string
    {
        return 'ORD-'.now()->format('Ymd').'-'.strtoupper(Str::random(5));
    }
}
