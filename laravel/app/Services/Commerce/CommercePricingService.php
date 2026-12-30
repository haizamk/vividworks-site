<?php

namespace App\Services\Commerce;

use App\Models\Commerce\CommerceCoupon;
use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceStore;
use Illuminate\Support\Carbon;

final class CommercePricingService
{
    public function calculateShippingSen(
        CommerceStore $store,
        string $shippingMethod,
        int $subtotalAfterDiscountSen,
    ): int {
        $method = strtolower(trim($shippingMethod));
        if ($method === 'pickup') {
            return 0;
        }

        $freeMin = $store->free_shipping_min_sen;
        $baseShipping = 0;
        if ($freeMin === null || $freeMin <= 0 || $subtotalAfterDiscountSen < $freeMin) {
            $baseShipping = $method === 'east_my'
                ? max(0, (int) $store->shipping_east_my_sen)
                : max(0, (int) $store->shipping_west_my_sen);
        }

        if ($method === 'cod') {
            return $baseShipping + max(0, (int) ($store->cod_fee_sen ?? 0));
        }

        return $baseShipping;
    }

    /**
     * @return array{valid: bool, discount_sen: int, coupon: ?CommerceCoupon, message?: string}
     */
    public function evaluateCoupon(
        CommerceStore $store,
        string $rawCode,
        int $subtotalSen,
    ): array {
        $code = strtoupper(trim($rawCode));
        if ($code === '') {
            return ['valid' => false, 'discount_sen' => 0, 'coupon' => null, 'message' => 'Sila masukkan kod kupon.'];
        }

        $coupon = CommerceCoupon::query()
            ->where('store_id', $store->id)
            ->where('code', $code)
            ->first();

        if ($coupon === null || ! $coupon->is_active) {
            return ['valid' => false, 'discount_sen' => 0, 'coupon' => null, 'message' => 'Kod kupon tidak sah atau tidak aktif.'];
        }

        $now = Carbon::now();
        if ($coupon->starts_at !== null && $now->lt($coupon->starts_at)) {
            return ['valid' => false, 'discount_sen' => 0, 'coupon' => null, 'message' => 'Kupon belum boleh digunakan lagi.'];
        }
        if ($coupon->expires_at !== null && $now->gt($coupon->expires_at)) {
            return ['valid' => false, 'discount_sen' => 0, 'coupon' => null, 'message' => 'Kod kupon telah tamat tempoh.'];
        }
        if ($coupon->max_uses !== null && $coupon->used_count >= $coupon->max_uses) {
            return ['valid' => false, 'discount_sen' => 0, 'coupon' => null, 'message' => 'Had penggunaan kupon telah habis.'];
        }
        if ($subtotalSen < (int) $coupon->min_order_sen) {
            $minRm = number_format(((int) $coupon->min_order_sen) / 100, 2);

            return [
                'valid' => false,
                'discount_sen' => 0,
                'coupon' => null,
                'message' => "Belian minimum RM{$minRm} diperlukan untuk kupon ini.",
            ];
        }

        if ($coupon->discount_type === 'percent') {
            $pct = min(100, max(0, (int) $coupon->discount_value));
            $discount = (int) floor(($subtotalSen * $pct) / 100);
        } else {
            $discount = max(0, (int) $coupon->discount_value);
        }

        $discount = min($discount, max(0, $subtotalSen));

        return [
            'valid' => true,
            'discount_sen' => $discount,
            'coupon' => $coupon,
        ];
    }

    /**
     * @param  list<array{product_name: string, variant_label?: ?string, quantity: int, line_total_sen: int}>  $items
     */
    public function buildWhatsAppOrderUrl(
        CommerceStore $store,
        CommerceOrder $order,
        array $items,
        string $trackingUrl = '',
    ): ?string {
        $digits = preg_replace('/\D+/', '', (string) ($store->whatsapp_number ?? ''));
        if (! is_string($digits) || strlen($digits) < 8) {
            return null;
        }
        if (str_starts_with($digits, '0')) {
            $digits = '6'.$digits;
        }

        $lines = [
            "Salam {$store->store_name}, saya ingin membuat pesanan baharu:",
            "No. Pesanan: *{$order->order_number}*",
            '',
            '*Item Pesanan:*',
        ];

        foreach ($items as $item) {
            $variant = filled($item['variant_label'] ?? null) ? " ({$item['variant_label']})" : '';
            $amount = $this->formatMyr((int) $item['line_total_sen']);
            $lines[] = "- {$item['product_name']}{$variant} x{$item['quantity']} = {$amount}";
        }

        $lines[] = '';
        $lines[] = 'Subtotal: '.$this->formatMyr((int) $order->subtotal_sen);
        if ((int) $order->discount_sen > 0) {
            $lines[] = 'Diskaun: -'.$this->formatMyr((int) $order->discount_sen);
        }
        $lines[] = 'Penghantaran ('.$this->shippingLabel($order->shipping_method).'): '.$this->formatMyr((int) $order->shipping_sen);
        $lines[] = '*Jumlah: '.$this->formatMyr((int) $order->total_sen).'*';
        $lines[] = '';
        $lines[] = "Nama: {$order->customer_name}";
        $lines[] = "Telefon: {$order->customer_phone}";
        if (filled($order->shipping_address)) {
            $lines[] = "Alamat: {$order->shipping_address}";
        }
        if ($trackingUrl !== '') {
            $lines[] = "Semak Pesanan: {$trackingUrl}";
        }

        return 'https://wa.me/'.$digits.'?text='.rawurlencode(implode("\n", $lines));
    }

    public function formatMyr(int $sen): string
    {
        return 'RM'.number_format($sen / 100, 2);
    }

    private function shippingLabel(string $method): string
    {
        return match ($method) {
            'east_my' => 'Sabah/Sarawak',
            'cod' => 'COD',
            'pickup' => 'Ambil Sendiri',
            default => 'Semenanjung',
        };
    }
}
