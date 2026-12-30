<?php

namespace App\Http\Controllers\Api\ServisLoka;

use App\Http\Controllers\Controller;
use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use App\Models\SitePublication;
use App\Services\ServisLoka\ServisLokaBookingService;
use App\Services\ServisLoka\ServisLokaPaymentGatewayService;
use App\Services\ServisLoka\ServisLokaWhatsAppService;
use App\Support\SitePublish\Cloudflare\CloudflarePublishApiClient;
use App\Support\SitePublish\Cloudflare\CloudflarePublishDeliveryConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class ServisLokaPublicController extends Controller
{
    private const ALLOWED_IMAGE_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function showBusiness(string $slug): JsonResponse
    {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $packages = $business->packages()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(static fn ($p): array => [
                'id' => $p->id,
                'category' => $p->category,
                'name' => $p->name,
                'slug' => $p->slug,
                'description' => $p->description,
                'image_url' => $p->image_url,
                'price_type' => $p->price_type,
                'base_price_sen' => (int) $p->base_price_sen,
                'price_unit_label' => $p->price_unit_label ?: '/unit',
                'duration_minutes' => (int) $p->duration_minutes,
                'supported_ac_types' => $p->supported_ac_types_json ?? ['Wall-Mounted Split', 'Inverter', 'Cassette'],
                'included_items' => $p->included_items_json ?? [],
                'confirmation_mode' => $p->confirmation_mode,
                'payment_mode' => $p->payment_mode,
                'is_popular' => (bool) $p->is_popular,
            ]);

        $slots = $business->timeSlots()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('start_time')
            ->get()
            ->map(static fn ($s): array => [
                'id' => $s->id,
                'label' => $s->label,
                'start_time' => $s->start_time,
                'end_time' => $s->end_time,
                'capacity' => (int) $s->capacity,
            ]);

        return response()->json([
            'business' => [
                'business_name' => $business->business_name,
                'tagline' => $business->tagline ?: 'Pakar Servis & Pembaikan Aircond',
                'logo_url' => $business->logo_url,
                'primary_color' => $business->primary_color ?: '#0E746D',
                'hero_title' => $business->hero_title ?: 'Servis Aircond Tanpa Pening Kepala',
                'hero_subtitle' => $business->hero_subtitle ?: 'Tempah servis dan pembaikan aircond dengan mudah. Kami uruskan selebihnya.',
                'hero_image_url' => $business->hero_image_url,
                'phone' => $business->phone ?: $business->whatsapp_number,
                'email' => $business->email,
                'whatsapp_number' => $business->whatsapp_number,
                'whatsapp_enabled' => (bool) $business->whatsapp_enabled,
                'operating_days' => $business->operating_days ?: 'Isnin – Sabtu',
                'operating_hours' => $business->operating_hours ?: '9.00 pagi – 6.00 petang',
                'service_areas' => $business->service_areas ?: 'Kajang, Bangi, Putrajaya, Semenyih dan kawasan sekitar',
                'online_payment_enabled' => $business->online_payment_enabled && $business->hasPaymentCredentials(),
                'payment_provider' => $business->online_payment_enabled && $business->hasPaymentCredentials() ? $business->payment_provider : null,
                'default_travel_fee_sen' => (int) ($business->default_travel_fee_sen ?? 0),
                'template_version' => $business->template_version ?: '1.0',
            ],
            'packages' => $packages,
            'slots' => $slots,
        ]);
    }

    public function availability(
        Request $request,
        string $slug,
        ServisLokaBookingService $service,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'date' => ['required', 'date_format:Y-m-d'],
        ]);

        return response()->json($service->availabilityForDate($business, $validated['date']));
    }

    /**
     * Rate-limited guest damage photo upload for inspection/repair bookings.
     * Enforces magic-byte image verification (JPG/PNG/WebP only, max 5 MB).
     */
    public function uploadDamagePhoto(
        Request $request,
        string $slug,
        CloudflarePublishApiClient $r2Client,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $request->validate([
            'file' => ['required', 'file', 'max:5120'],
        ]);

        $file = $request->file('file');
        $realPath = $file?->getRealPath();
        if (! $file || ! $realPath || ! is_readable($realPath)) {
            throw ValidationException::withMessages(['file' => ['Fail gambar tidak dapat dibaca.']]);
        }

        $info = @getimagesize($realPath);
        $mime = is_array($info) ? strtolower((string) ($info['mime'] ?? '')) : '';
        if (! isset(self::ALLOWED_IMAGE_EXTENSIONS[$mime])) {
            throw ValidationException::withMessages([
                'file' => ['Hanya gambar JPG, PNG atau WebP yang sah dibenarkan.'],
            ]);
        }

        if (! CloudflarePublishDeliveryConfig::configured()) {
            return response()->json([
                'message' => 'Storan gambar belum dikonfigurasi buat masa ini.',
            ], 503);
        }

        $bytes = @file_get_contents($realPath);
        if ($bytes === false || $bytes === '') {
            throw ValidationException::withMessages(['file' => ['Fail gambar kosong atau rosak.']]);
        }

        $ext = self::ALLOWED_IMAGE_EXTENSIONS[$mime];
        $key = "servisloka-damage/{$business->tenant_id}/".Str::uuid().".{$ext}";

        try {
            $r2Client->putR2Object($key, $bytes, $mime);
        } catch (Throwable) {
            return response()->json(['message' => 'Gagal memuat naik gambar kerosakan.'], 502);
        }

        $publicBase = rtrim((string) config('ai-routing.r2_public_base_url', 'https://assets.gosme.my'), '/');

        return response()->json([
            'ok' => true,
            'url' => $publicBase.'/'.$key,
            'mime_type' => $mime,
            'size_bytes' => strlen($bytes),
        ], 201);
    }

    public function createBooking(
        Request $request,
        string $slug,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
        ServisLokaPaymentGatewayService $gateway,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'package_id' => ['required', 'uuid'],
            'time_slot_id' => ['required', 'uuid'],
            'preferred_date' => ['required', 'date_format:Y-m-d'],
            'customer_name' => ['required', 'string', 'min:2', 'max:160'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:40'],
            'customer_email' => ['nullable', 'email', 'max:180'],
            'service_address' => ['required', 'string', 'min:5', 'max:1000'],
            'postcode' => ['nullable', 'string', 'max:16'],
            'area' => ['nullable', 'string', 'max:120'],
            'unit_count' => ['sometimes', 'integer', 'min:1', 'max:20'],
            'ac_type' => ['nullable', 'string', 'max:80'],
            'ac_brand_model' => ['nullable', 'string', 'max:120'],
            'problem_description' => ['nullable', 'string', 'max:1500'],
            'damage_photo_urls' => ['sometimes', 'nullable', 'array', 'max:5'],
            'damage_photo_urls.*' => ['url', 'max:2000'],
            'customer_notes' => ['nullable', 'string', 'max:1000'],
            'return_url' => ['nullable', 'url', 'max:2000'],
        ]);

        $package = $business->packages()->where('is_active', true)->whereKey($validated['package_id'])->first();
        if ($package === null) {
            return response()->json(['message' => 'Pakej servis tidak ditemui.'], 404);
        }

        $slot = $business->timeSlots()->where('is_active', true)->whereKey($validated['time_slot_id'])->first();
        if ($slot === null) {
            return response()->json(['message' => 'Slot masa tidak ditemui.'], 404);
        }

        try {
            $booking = $service->createBooking($business, $package, $slot, $validated);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 409 ? 409 : 422);
        }

        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $trackingBase = trim((string) ($validated['return_url'] ?? ''));
        $trackingUrl = $trackingBase !== ''
            ? rtrim($trackingBase, '/').'/jejak/'.$booking->tracking_token
            : $spaBase.'/servisloka/'.$slug.'/jejak/'.$booking->tracking_token;

        $paymentUrl = null;
        if ($booking->payment_mode === 'fpx_prepay' && $business->online_payment_enabled && $business->hasPaymentCredentials()) {
            $callbackUrl = url("/api/webhooks/servisloka/{$business->payment_provider}/{$business->id}");
            try {
                $bill = $gateway->createPayment($business, $booking, $trackingUrl, $callbackUrl);
                $booking->forceFill(['payment_reference' => $bill['reference']])->save();
                $paymentUrl = $bill['payment_url'];
            } catch (RuntimeException $e) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'booking' => $this->serializePublicBooking($booking, $service),
                ], 502);
            }
        }

        $event = $booking->status === 'confirmed' ? 'confirmed' : 'request_received';
        $notif = $wa->dispatchBookingNotification($business, $booking, $event, $trackingUrl);
        $ownerMsg = $wa->buildMessage($business, $booking, 'request_received', $trackingUrl);
        $ownerWaUrl = $wa->buildWhatsAppLink($business->whatsapp_number, $ownerMsg);

        return response()->json([
            'booking' => $this->serializePublicBooking($booking, $service),
            'tracking_url' => $trackingUrl,
            'payment_url' => $paymentUrl,
            'whatsapp_url' => $ownerWaUrl,
            'notification_status' => $notif['status'],
            'notification_channel' => $notif['channel'],
        ], 201);
    }

    public function showTracking(
        string $slug,
        string $token,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $booking = $business->bookings()
            ->with(['package', 'timeSlot', 'statusLogs', 'quote.items'])
            ->where('tracking_token', $token)
            ->first();

        if ($booking === null) {
            return response()->json(['message' => 'Rekod tempahan tidak ditemui.'], 404);
        }

        $msg = "Halo {$business->business_name}, saya ingin bertanya mengenai tempahan {$booking->booking_number}.";

        return response()->json([
            'booking' => $this->serializePublicBooking($booking, $service),
            'whatsapp_url' => $wa->buildWhatsAppLink($business->whatsapp_number, $msg),
        ]);
    }

    public function decideQuote(
        Request $request,
        string $slug,
        string $token,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $booking = $business->bookings()->where('tracking_token', $token)->first();
        if ($booking === null) {
            return response()->json(['message' => 'Rekod tempahan tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'customer_note' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $quote = $service->decideQuote($booking, $validated['decision'], $validated['customer_note'] ?? null);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 404 ? 404 : 422);
        }

        $fresh = $booking->fresh(['package', 'timeSlot', 'statusLogs', 'quote.items']);
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $trackingUrl = $spaBase.'/servisloka/'.$slug.'/jejak/'.$fresh->tracking_token;
        $wa->dispatchBookingNotification(
            $business,
            $fresh,
            'status_update',
            $trackingUrl,
            (int) $quote->total_sen,
            $business->whatsapp_number,
        );

        return response()->json([
            'quote' => $quote,
            'booking' => $this->serializePublicBooking($fresh, $service),
        ]);
    }

    public function lookup(
        Request $request,
        string $slug,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveBusinessBySlug($slug);
        if ($business === null) {
            return response()->json(['message' => 'Perniagaan servis tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'booking_number' => ['required', 'string', 'max:40'],
            'customer_phone' => ['required', 'string', 'max:40'],
        ]);

        $booking = $business->bookings()
            ->with(['package', 'timeSlot', 'statusLogs', 'quote.items'])
            ->whereRaw('UPPER(booking_number) = ?', [strtoupper(trim($validated['booking_number']))])
            ->first();

        if ($booking === null) {
            return response()->json(['message' => 'No. rujukan tidak ditemui. Sila semak semula.'], 404);
        }

        $inputDigits = preg_replace('/\D+/', '', $validated['customer_phone']) ?? '';
        $storedDigits = preg_replace('/\D+/', '', (string) $booking->customer_phone) ?? '';
        if ($inputDigits === '' || ! str_ends_with($storedDigits, substr($inputDigits, -8))) {
            return response()->json(['message' => 'No. WhatsApp tidak sepadan dengan rekod tempahan.'], 404);
        }

        $msg = "Halo {$business->business_name}, saya ingin semak status tempahan {$booking->booking_number}.";

        return response()->json([
            'booking' => $this->serializePublicBooking($booking, $service),
            'whatsapp_url' => $wa->buildWhatsAppLink($business->whatsapp_number, $msg),
        ]);
    }

    private function resolveBusinessBySlug(string $slug): ?ServisLokaBusiness
    {
        $pub = SitePublication::query()
            ->where('slug', $slug)
            ->orWhere('slug', 'vw-'.$slug)
            ->first();

        if ($pub === null) {
            return null;
        }

        return ServisLokaBusiness::query()
            ->where('project_id', $pub->project_id)
            ->where('status', 'active')
            ->first();
    }

    /**
     * Public tracking payload strictly masks the full street address.
     *
     * @return array<string, mixed>
     */
    private function serializePublicBooking(ServisLokaBooking $booking, ServisLokaBookingService $service): array
    {
        return [
            'booking_number' => $booking->booking_number,
            'tracking_token' => $booking->tracking_token,
            'service_name' => $booking->package?->name ?? 'Servis Aircond',
            'service_category' => $booking->package?->category ?? 'service',
            'preferred_date' => $booking->preferred_date->toDateString(),
            'slot_label' => $booking->slot_label,
            'masked_address' => $service->maskAddress($booking->service_address, $booking->area, $booking->postcode),
            'area' => $booking->area,
            'status' => $booking->status,
            'status_label' => ServisLokaWhatsAppService::STATUS_LABELS[$booking->status] ?? $booking->status,
            'confirmation_mode' => $booking->confirmation_mode,
            'payment_mode' => $booking->payment_mode,
            'payment_status' => $booking->payment_status,
            'unit_count' => (int) $booking->unit_count,
            'ac_type' => $booking->ac_type,
            'ac_brand_model' => $booking->ac_brand_model,
            'problem_description' => $booking->problem_description,
            'estimated_total_sen' => (int) $booking->estimated_total_sen,
            'travel_fee_sen' => (int) $booking->travel_fee_sen,
            'final_total_sen' => (int) $booking->final_total_sen,
            'assigned_technician' => $booking->assigned_technician,
            'status_logs' => $booking->statusLogs->map(static fn ($l): array => [
                'id' => $l->id,
                'from_status' => $l->from_status,
                'to_status' => $l->to_status,
                'to_status_label' => ServisLokaWhatsAppService::STATUS_LABELS[$l->to_status] ?? $l->to_status,
                'actor_name' => $l->actor_name,
                'public_note' => $l->public_note,
                'created_at' => $l->created_at?->toIso8601String(),
            ])->values()->all(),
            'quote' => $booking->quote ? [
                'id' => $booking->quote->id,
                'status' => $booking->quote->status,
                'total_sen' => (int) $booking->quote->total_sen,
                'owner_note' => $booking->quote->owner_note,
                'customer_note' => $booking->quote->customer_note,
                'items' => $booking->quote->items->map(static fn ($it): array => [
                    'id' => $it->id,
                    'item_type' => $it->item_type,
                    'label' => $it->label,
                    'qty' => (int) $it->qty,
                    'unit_price_sen' => (int) $it->unit_price_sen,
                    'line_total_sen' => (int) $it->line_total_sen,
                ])->values()->all(),
            ] : null,
        ];
    }
}
