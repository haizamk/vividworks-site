<?php

namespace App\Http\Controllers\Api\StayLoka;

use App\Http\Controllers\Controller;
use App\Models\SitePublication;
use App\Models\StayLoka\StayLokaBooking;
use App\Models\StayLoka\StayLokaProperty;
use App\Models\StayLoka\StayLokaUnit;
use App\Services\StayLoka\StayLokaBookingService;
use App\Services\StayLoka\StayLokaNotificationService;
use App\Services\StayLoka\StayLokaPaymentGatewayService;
use App\Services\StayLoka\StayLokaPricingService;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use InvalidArgumentException;
use RuntimeException;

class StayLokaPublicController extends Controller
{
    public function showProperty(string $slug): JsonResponse
    {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $units = $property->units()
            ->where('is_active', true)
            ->with('seasonalRates:id,unit_id,label,start_date,end_date,nightly_rate_sen')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get()
            ->map(static fn (StayLokaUnit $u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'slug' => $u->slug,
                'unit_type' => $u->unit_type,
                'description' => $u->description,
                'bedrooms' => $u->bedrooms,
                'max_guests' => $u->max_guests,
                'amenities' => $u->amenities_json ?? [],
                'address' => $u->address ?: $property->address,
                'image_url' => $u->image_url,
                'gallery_urls' => $u->gallery_urls ?? [],
                'weekday_rate_sen' => (int) $u->weekday_rate_sen,
                'weekend_rate_sen' => (int) $u->weekend_rate_sen,
                'cleaning_fee_sen' => (int) $u->cleaning_fee_sen,
                'min_nights' => (int) $u->min_nights,
                'seasonal_rates' => $u->seasonalRates->map(static fn ($sr): array => [
                    'id' => $sr->id,
                    'label' => $sr->label,
                    'start_date' => $sr->start_date->toDateString(),
                    'end_date' => $sr->end_date->toDateString(),
                    'nightly_rate_sen' => (int) $sr->nightly_rate_sen,
                ])->values()->all(),
            ]);

        return response()->json([
            'property' => [
                'property_name' => $property->property_name,
                'logo_url' => $property->logo_url,
                'primary_color' => $property->primary_color ?: '#075B46',
                'hero_title' => $property->hero_title ?: 'Percutian Tenang, Kenangan Indah',
                'hero_subtitle' => $property->hero_subtitle ?: 'Homestay & chalet selesa di tengah alam semula jadi Malaysia.',
                'hero_image_url' => $property->hero_image_url,
                'address' => $property->address,
                'operating_hours' => $property->operating_hours ?: '8.00 pagi – 10.00 malam',
                'currency' => $property->currency ?: 'MYR',
                'whatsapp_number' => $property->whatsapp_number,
                'whatsapp_booking_enabled' => $property->whatsapp_booking_enabled && filled($property->whatsapp_number),
                'online_payment_enabled' => $property->online_payment_enabled && $property->hasPaymentCredentials(),
                'payment_provider' => $property->online_payment_enabled && $property->hasPaymentCredentials()
                    ? $property->payment_provider
                    : null,
                'deposit_percent' => (int) $property->deposit_percent,
                'weekend_days' => $property->weekendDays(),
                'check_in_time' => $property->check_in_time ?: '15:00',
                'check_out_time' => $property->check_out_time ?: '12:00',
                'cancellation_policy' => $property->cancellation_policy,
                'hold_minutes' => (int) ($property->hold_minutes ?: 15),
                'min_lead_days' => (int) ($property->min_lead_days ?? 0),
                'max_advance_days' => (int) ($property->max_advance_days ?: 180),
                'template_version' => $property->template_version ?: '1.0',
            ],
            'units' => $units,
        ]);
    }

    public function unitAvailability(
        Request $request,
        string $slug,
        string $unitId,
        StayLokaBookingService $bookings,
    ): JsonResponse {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }
        $unit = $property->units()->where('is_active', true)->whereKey($unitId)->first();
        if ($unit === null) {
            return response()->json(['message' => 'Unit tidak ditemui.'], 404);
        }

        $today = CarbonImmutable::now(StayLokaPricingService::TIMEZONE)->toDateString();
        $from = (string) ($request->query('from') ?: $today);
        $to = (string) ($request->query('to') ?: CarbonImmutable::now(StayLokaPricingService::TIMEZONE)->addMonths(6)->toDateString());

        return response()->json($bookings->availabilityForUnit($unit, $from, $to));
    }

    public function quote(
        Request $request,
        string $slug,
        StayLokaPricingService $pricing,
    ): JsonResponse {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'unit_id' => ['required', 'uuid'],
            'check_in_date' => ['required', 'date_format:Y-m-d'],
            'check_out_date' => ['required', 'date_format:Y-m-d'],
            'guests_count' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $unit = $property->units()->where('is_active', true)->whereKey($validated['unit_id'])->first();
        if ($unit === null) {
            return response()->json(['message' => 'Unit tidak ditemui.'], 404);
        }

        try {
            $quote = $pricing->quote(
                $property,
                $unit,
                $validated['check_in_date'],
                $validated['check_out_date'],
                (int) ($validated['guests_count'] ?? 1),
            );
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json($quote);
    }

    public function createBooking(
        Request $request,
        string $slug,
        StayLokaBookingService $bookings,
        StayLokaPaymentGatewayService $gateway,
        StayLokaNotificationService $notifications,
    ): JsonResponse {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'unit_id' => ['required', 'uuid'],
            'guest_name' => ['required', 'string', 'min:2', 'max:160'],
            'guest_phone' => ['required', 'string', 'min:8', 'max:40'],
            'guest_email' => ['nullable', 'email', 'max:180'],
            'adults_count' => ['required', 'integer', 'min:1', 'max:40'],
            'children_count' => ['sometimes', 'integer', 'min:0', 'max:40'],
            'check_in_date' => ['required', 'date_format:Y-m-d'],
            'check_out_date' => ['required', 'date_format:Y-m-d'],
            'payment_method' => ['required', Rule::in(['toyyibpay', 'billplz', 'whatsapp'])],
            'policy_accepted' => ['accepted'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'return_url' => ['nullable', 'url', 'max:2000'],
        ]);

        $unit = $property->units()->where('is_active', true)->whereKey($validated['unit_id'])->first();
        if ($unit === null) {
            return response()->json(['message' => 'Unit penginapan tidak ditemui.'], 404);
        }

        if (in_array($validated['payment_method'], ['toyyibpay', 'billplz'], true)
            && (! $property->online_payment_enabled || ! $property->hasPaymentCredentials())) {
            return response()->json(['message' => 'Pembayaran FPX belum diaktifkan oleh pemilik.'], 422);
        }

        try {
            $booking = $bookings->createBooking($property, $unit, $validated);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 409 ? 409 : 422);
        }

        $paymentUrl = null;
        if (in_array($booking->payment_method, ['toyyibpay', 'billplz'], true)) {
            $returnBase = trim((string) ($validated['return_url'] ?? ''));
            $returnUrl = $returnBase !== ''
                ? $returnBase.(str_contains($returnBase, '?') ? '&' : '?').'booking='.$booking->tracking_token
                : url("/stayloka/{$slug}?booking={$booking->tracking_token}");
            $callbackUrl = url("/api/webhooks/stayloka/{$property->payment_provider}/{$property->id}");

            try {
                $bill = $gateway->createDepositPayment($property, $booking, $returnUrl, $callbackUrl);
                $booking->forceFill(['payment_reference' => $bill['reference']])->save();
                $paymentUrl = $bill['payment_url'];
            } catch (RuntimeException $e) {
                return response()->json([
                    'message' => $e->getMessage(),
                    'booking' => $this->serializePublicBooking($booking, $unit),
                ], 502);
            }
        }

        $waMessage = $notifications->buildConfirmationMessage($property, $unit, $booking);
        $waUrl = $booking->payment_method === 'whatsapp'
            ? $notifications->buildWhatsAppLink($property->whatsapp_number, $waMessage)
            : null;

        return response()->json([
            'booking' => $this->serializePublicBooking($booking->fresh(), $unit),
            'payment_url' => $paymentUrl,
            'whatsapp_url' => $waUrl,
        ], 201);
    }

    public function showBooking(string $slug, string $token): JsonResponse
    {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $booking = $property->bookings()->with('unit')->where('tracking_token', $token)->first();
        if ($booking === null) {
            return response()->json(['message' => 'Tempahan tidak ditemui.'], 404);
        }

        return response()->json([
            'booking' => $this->serializePublicBooking($booking, $booking->unit),
            'can_retry_payment' => $booking->payment_status !== 'paid'
                && in_array($booking->payment_method, ['toyyibpay', 'billplz'], true)
                && in_array($booking->status, ['pending_payment', 'expired'], true)
                && $property->online_payment_enabled
                && $property->hasPaymentCredentials(),
        ]);
    }

    public function retryPayment(
        Request $request,
        string $slug,
        string $token,
        StayLokaPaymentGatewayService $gateway,
    ): JsonResponse {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $booking = $property->bookings()->where('tracking_token', $token)->first();
        if ($booking === null) {
            return response()->json(['message' => 'Tempahan tidak ditemui.'], 404);
        }

        if ($booking->payment_status === 'paid') {
            return response()->json(['message' => 'Deposit bagi tempahan ini telah pun disahkan.'], 422);
        }

        $returnBase = trim((string) $request->input('return_url', ''));
        $returnUrl = $returnBase !== ''
            ? $returnBase.(str_contains($returnBase, '?') ? '&' : '?').'booking='.$booking->tracking_token
            : url("/stayloka/{$slug}?booking={$booking->tracking_token}");
        $callbackUrl = url("/api/webhooks/stayloka/{$property->payment_provider}/{$property->id}");

        $holdMinutes = max(5, min(60, (int) ($property->hold_minutes ?: 15)));
        if ($booking->status === 'pending_payment') {
            $booking->forceFill(['hold_expires_at' => now()->addMinutes($holdMinutes)])->save();
        }

        $bill = $gateway->createDepositPayment($property, $booking, $returnUrl, $callbackUrl);
        $booking->forceFill(['payment_reference' => $bill['reference']])->save();

        return response()->json([
            'booking_number' => $booking->booking_number,
            'payment_url' => $bill['payment_url'],
        ]);
    }

    public function lookup(Request $request, string $slug): JsonResponse
    {
        $property = $this->resolvePropertyBySlug($slug);
        if ($property === null) {
            return response()->json(['message' => 'Penginapan tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'booking_number' => ['required', 'string', 'max:40'],
            'guest_phone' => ['required', 'string', 'max:40'],
        ]);

        $phoneDigits = preg_replace('/\D+/', '', $validated['guest_phone']);
        $booking = $property->bookings()
            ->with('unit')
            ->whereRaw('UPPER(booking_number) = ?', [strtoupper(trim($validated['booking_number']))])
            ->first();

        if ($booking === null) {
            return response()->json(['message' => 'Tempahan tidak ditemui. Sila semak semula nombor rujukan.'], 404);
        }

        $storedDigits = preg_replace('/\D+/', '', (string) $booking->guest_phone);
        if ($phoneDigits === '' || ! str_ends_with($storedDigits, substr($phoneDigits, -8))) {
            return response()->json(['message' => 'Nombor WhatsApp tidak sepadan dengan rekod tempahan.'], 404);
        }

        return response()->json([
            'booking' => $this->serializePublicBooking($booking, $booking->unit),
            'can_retry_payment' => $booking->payment_status !== 'paid'
                && in_array($booking->payment_method, ['toyyibpay', 'billplz'], true)
                && in_array($booking->status, ['pending_payment', 'expired'], true),
        ]);
    }

    private function resolvePropertyBySlug(string $slug): ?StayLokaProperty
    {
        $pub = SitePublication::query()
            ->where('slug', $slug)
            ->orWhere('slug', 'vw-'.$slug)
            ->first();

        if ($pub === null) {
            return null;
        }

        return StayLokaProperty::query()
            ->where('project_id', $pub->project_id)
            ->where('status', 'active')
            ->first();
    }

    /**
     * Note per owner decision: Google Maps URL is sent via WhatsApp after confirmation,
     * NOT exposed as a primary public field on unconfirmed responses.
     *
     * @return array<string, mixed>
     */
    private function serializePublicBooking(StayLokaBooking $booking, ?StayLokaUnit $unit): array
    {
        return [
            'booking_number' => $booking->booking_number,
            'tracking_token' => $booking->tracking_token,
            'unit_id' => $booking->unit_id,
            'unit_name' => $unit?->name ?? 'Unit Penginapan',
            'unit_image_url' => $unit?->image_url,
            'guest_name' => $booking->guest_name,
            'adults_count' => (int) $booking->adults_count,
            'children_count' => (int) $booking->children_count,
            'guests_count' => (int) $booking->guests_count,
            'check_in_date' => $booking->check_in_date->toDateString(),
            'check_out_date' => $booking->check_out_date->toDateString(),
            'nights_count' => (int) $booking->nights_count,
            'accommodation_sen' => (int) $booking->accommodation_sen,
            'cleaning_fee_sen' => (int) $booking->cleaning_fee_sen,
            'total_sen' => (int) $booking->total_sen,
            'deposit_percent' => (int) $booking->deposit_percent,
            'deposit_sen' => (int) $booking->deposit_sen,
            'balance_sen' => (int) $booking->balance_sen,
            'status' => $booking->status,
            'payment_method' => $booking->payment_method,
            'payment_status' => $booking->payment_status,
            'payment_reference' => $booking->payment_reference,
            'hold_expires_at' => $booking->hold_expires_at?->toIso8601String(),
            'paid_at' => $booking->paid_at?->toIso8601String(),
            'balance_paid_at' => $booking->balance_paid_at?->toIso8601String(),
            'price_breakdown' => $booking->price_breakdown_json,
        ];
    }
}
