<?php

namespace App\Http\Controllers\Api\Commerce;

use App\Http\Controllers\Controller;
use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceStore;
use App\Models\SitePublication;
use App\Services\Commerce\CommerceEntitlementService;
use App\Services\Commerce\CommerceOrderService;
use App\Services\Commerce\CommercePricingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class CommercePublicStorefrontController extends Controller
{
    public function showStore(
        Request $request,
        string $slug,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        [$publication, $store] = $this->resolvePublicStore($slug, $entitlements);

        $q = trim((string) $request->query('q', ''));
        $categorySlug = trim((string) $request->query('category', ''));
        $sort = trim((string) $request->query('sort', 'featured'));

        $categories = $store->categories()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $productsQuery = $store->products()
            ->where('is_active', true)
            ->with('category:id,name,slug');

        if ($q !== '') {
            $like = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $q).'%';
            $productsQuery->where(function ($sub) use ($like): void {
                $sub->where('name', 'ilike', $like)->orWhere('description', 'ilike', $like);
            });
        }

        if ($categorySlug !== '') {
            $productsQuery->whereHas('category', fn ($sub) => $sub->where('slug', $categorySlug));
        }

        match ($sort) {
            'price_asc' => $productsQuery->orderBy('price_sen'),
            'price_desc' => $productsQuery->orderByDesc('price_sen'),
            'newest' => $productsQuery->orderByDesc('created_at'),
            default => $productsQuery->orderByDesc('is_featured')->orderBy('sort_order')->orderByDesc('created_at'),
        };

        $products = $productsQuery->limit(200)->get([
            'id', 'category_id', 'name', 'slug', 'sku', 'description',
            'price_sen', 'compare_at_price_sen', 'stock_qty', 'track_stock',
            'image_url', 'gallery_urls', 'variants', 'is_featured',
        ]);

        return response()->json([
            'store' => [
                'store_name' => $store->store_name,
                'store_logo_url' => $store->store_logo_url,
                'primary_color' => $store->primary_color ?: '#0F6B54',
                'hero_title' => $store->hero_title,
                'hero_subtitle' => $store->hero_subtitle,
                'hero_image_url' => $store->hero_image_url,
                'operating_hours' => $store->operating_hours,
                'currency' => $store->currency,
                'site_url' => $publication->publicBaseUrl().'/',
                'whatsapp_order_enabled' => $store->whatsapp_order_enabled && filled($store->whatsapp_number),
                'online_payment_enabled' => $store->online_payment_enabled && $store->hasPaymentCredentials(),
                'payment_provider' => $store->online_payment_enabled && $store->hasPaymentCredentials()
                    ? $store->payment_provider
                    : null,
                'shipping' => [
                    'west_my_sen' => $store->shipping_west_my_sen,
                    'east_my_sen' => $store->shipping_east_my_sen,
                    'free_shipping_min_sen' => $store->free_shipping_min_sen,
                    'cod_enabled' => $store->cod_enabled,
                    'cod_fee_sen' => (int) ($store->cod_fee_sen ?? 0),
                    'pickup_enabled' => $store->pickup_enabled,
                    'pickup_address' => $store->pickup_address,
                ],
                'pixels' => [
                    'meta_pixel_id' => $store->meta_pixel_id,
                    'tiktok_pixel_id' => $store->tiktok_pixel_id,
                    'ga4_measurement_id' => $store->ga4_measurement_id,
                ],
            ],
            'categories' => $categories,
            'products' => $products,
        ]);
    }

    public function validateCoupon(
        Request $request,
        string $slug,
        CommerceEntitlementService $entitlements,
        CommercePricingService $pricing,
    ): JsonResponse {
        [, $store] = $this->resolvePublicStore($slug, $entitlements);
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'subtotal_sen' => ['required', 'integer', 'min:0'],
        ]);

        $eval = $pricing->evaluateCoupon($store, $validated['code'], (int) $validated['subtotal_sen']);
        if (! $eval['valid']) {
            return response()->json(['valid' => false, 'message' => $eval['message'] ?? 'Kupon tidak sah.'], 422);
        }

        return response()->json([
            'valid' => true,
            'code' => $eval['coupon']?->code,
            'discount_sen' => $eval['discount_sen'],
        ]);
    }

    public function createOrder(
        Request $request,
        string $slug,
        CommerceEntitlementService $entitlements,
        CommerceOrderService $orders,
    ): JsonResponse {
        [$publication, $store] = $this->resolvePublicStore($slug, $entitlements);

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:50'],
            'items.*.product_id' => ['required', 'uuid'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'items.*.variant_label' => ['nullable', 'string', 'max:120'],
            'customer_name' => ['required', 'string', 'min:2', 'max:160'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
            'customer_email' => ['nullable', 'email', 'max:180'],
            'shipping_method' => ['required', Rule::in(['west_my', 'east_my', 'cod', 'pickup'])],
            'shipping_address' => ['nullable', 'string', 'max:1000'],
            'payment_method' => ['required', Rule::in(['whatsapp', 'toyyibpay', 'billplz', 'cod'])],
            'coupon_code' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $result = $orders->placePublicOrder($store, $validated, $publication->publicBaseUrl());
        $order = $result['order'];

        return response()->json([
            'order' => $this->serializePublicOrder($order),
            'whatsapp_url' => $result['whatsapp_url'],
            'payment_url' => $result['payment_url'],
        ], 201);
    }

    public function lookupOrder(
        Request $request,
        string $slug,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        [, $store] = $this->resolvePublicStore($slug, $entitlements);
        $validated = $request->validate([
            'order_number' => ['required', 'string', 'max:32'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:32'],
        ]);

        $orderNumber = strtoupper(trim($validated['order_number']));
        $inputDigits = preg_replace('/\D+/', '', $validated['customer_phone']) ?: '';
        $inputTail = strlen($inputDigits) >= 8 ? substr($inputDigits, -8) : $inputDigits;

        $order = CommerceOrder::query()
            ->where('store_id', $store->id)
            ->where('order_number', $orderNumber)
            ->with('items')
            ->first();

        $storedDigits = $order ? (preg_replace('/\D+/', '', $order->customer_phone) ?: '') : '';
        $storedTail = strlen($storedDigits) >= 8 ? substr($storedDigits, -8) : $storedDigits;

        if ($order === null || $inputTail === '' || $inputTail !== $storedTail) {
            return response()->json([
                'message' => 'Pesanan tidak dijumpai. Sila semak nombor pesanan dan nombor WhatsApp anda.',
            ], 404);
        }

        return response()->json([
            'store_name' => $store->store_name,
            'order' => $this->serializePublicOrder($order),
            'can_retry_payment' => $order->payment_status !== 'paid'
                && $store->online_payment_enabled
                && $store->hasPaymentCredentials(),
        ]);
    }

    public function showOrder(
        string $slug,
        string $trackingToken,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        [, $store] = $this->resolvePublicStore($slug, $entitlements);
        $order = CommerceOrder::query()
            ->where('store_id', $store->id)
            ->where('tracking_token', $trackingToken)
            ->with('items')
            ->firstOrFail();

        return response()->json([
            'store_name' => $store->store_name,
            'order' => $this->serializePublicOrder($order),
            'can_retry_payment' => $order->payment_status !== 'paid'
                && $store->online_payment_enabled
                && $store->hasPaymentCredentials(),
        ]);
    }

    public function retryPayment(
        string $slug,
        string $trackingToken,
        CommerceEntitlementService $entitlements,
        CommerceOrderService $orders,
    ): JsonResponse {
        [$publication, $store] = $this->resolvePublicStore($slug, $entitlements);
        $order = CommerceOrder::query()
            ->where('store_id', $store->id)
            ->where('tracking_token', $trackingToken)
            ->firstOrFail();

        $payment = $orders->retryPayment($store, $order, $publication->publicBaseUrl());

        return response()->json([
            'payment_url' => $payment['payment_url'],
            'reference' => $payment['reference'],
        ]);
    }

    /**
     * @return array{0: SitePublication, 1: CommerceStore}
     */
    private function resolvePublicStore(string $slug, CommerceEntitlementService $entitlements): array
    {
        if (! Schema::hasTable('commerce_stores')) {
            abort(404, 'Kedai belum tersedia.');
        }

        $publication = SitePublication::query()
            ->where('slug', strtolower(trim($slug)))
            ->whereNotNull('active_release_id')
            ->firstOrFail();

        $store = CommerceStore::query()
            ->where('project_id', $publication->project_id)
            ->where('status', 'active')
            ->firstOrFail();

        $entitlement = $entitlements->forTenant($store->tenant_id);
        if (! $entitlement['allowed']) {
            abort(403, 'Modul kedai tidak aktif bagi pelan semasa.');
        }

        return [$publication, $store];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializePublicOrder(CommerceOrder $order): array
    {
        return [
            'order_number' => $order->order_number,
            'tracking_token' => $order->tracking_token,
            'status' => $order->status,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'shipping_method' => $order->shipping_method,
            'shipping_courier' => $order->shipping_courier,
            'shipping_tracking_number' => $order->shipping_tracking_number,
            'customer_name' => $order->customer_name,
            'coupon_code' => $order->coupon_code,
            'subtotal_sen' => $order->subtotal_sen,
            'discount_sen' => $order->discount_sen,
            'shipping_sen' => $order->shipping_sen,
            'total_sen' => $order->total_sen,
            'paid_at' => $order->paid_at?->toIso8601String(),
            'shipped_at' => $order->shipped_at?->toIso8601String(),
            'completed_at' => $order->completed_at?->toIso8601String(),
            'created_at' => $order->created_at?->toIso8601String(),
            'items' => $order->items->map(static fn ($item): array => [
                'product_name' => $item->product_name,
                'variant_label' => $item->variant_label,
                'quantity' => $item->quantity,
                'unit_price_sen' => $item->unit_price_sen,
                'line_total_sen' => $item->line_total_sen,
                'image_url' => $item->image_url,
            ])->values(),
        ];
    }
}
