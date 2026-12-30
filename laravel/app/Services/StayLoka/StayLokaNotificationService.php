<?php

namespace App\Services\StayLoka;

use App\Models\StayLoka\StayLokaBooking;
use App\Models\StayLoka\StayLokaProperty;
use App\Models\StayLoka\StayLokaUnit;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

final class StayLokaNotificationService
{
    public function buildConfirmationMessage(
        StayLokaProperty $property,
        StayLokaUnit $unit,
        StayLokaBooking $booking,
    ): string {
        $mapsUrl = trim((string) ($unit->google_maps_url ?: $property->google_maps_url ?: ''));
        $guests = $booking->children_count > 0
            ? "{$booking->adults_count} Dewasa, {$booking->children_count} Kanak-kanak"
            : "{$booking->guests_count} Dewasa";

        $lines = [
            "*Pengesahan Tempahan {$property->property_name}*",
            "No. Rujukan: *{$booking->booking_number}*",
            "Nama Tetamu: {$booking->guest_name}",
            "Unit: {$unit->name}",
            'Check-in: '.$booking->check_in_date->format('d M Y').' ('.$property->check_in_time.')',
            'Check-out: '.$booking->check_out_date->format('d M Y').' ('.$property->check_out_time.')',
            "Tempoh: {$booking->nights_count} malam",
            "Tetamu: {$guests}",
            'Jumlah Keseluruhan: '.$this->formatRm($booking->total_sen),
            'Deposit Dibayar: '.$this->formatRm($booking->deposit_sen),
        ];

        if ((int) $booking->balance_sen > 0) {
            $lines[] = 'Baki (Semasa Check-in): '.$this->formatRm($booking->balance_sen);
        }

        if ($mapsUrl !== '') {
            $lines[] = '';
            $lines[] = 'Lokasi Google Maps:';
            $lines[] = $mapsUrl;
        }

        $lines[] = '';
        $lines[] = 'Terima kasih kerana menempah bersama kami!';

        return implode("\n", $lines);
    }

    public function buildWhatsAppLink(?string $phone, string $message): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $phone);
        if ($digits === '' || $digits === null) {
            return null;
        }
        $intl = str_starts_with($digits, '0') ? '6'.$digits : $digits;

        return 'https://wa.me/'.$intl.'?text='.rawurlencode($message);
    }

    /**
     * Dispatches an HMAC-SHA256 signed booking confirmation event to the owner's
     * configured n8n / WhatsApp webhook (if set). Never throws into payment callback flow.
     */
    public function notifyConfirmedBooking(StayLokaBooking $booking): bool
    {
        $booking->loadMissing(['property', 'unit']);
        $property = $booking->property;
        $unit = $booking->unit;
        if ($property === null || $unit === null) {
            return false;
        }

        $webhookUrl = trim((string) ($property->whatsapp_webhook_url ?: ''));
        if ($webhookUrl === '' || ! str_starts_with($webhookUrl, 'https://')) {
            return false;
        }

        $message = $this->buildConfirmationMessage($property, $unit, $booking);
        $mapsUrl = trim((string) ($unit->google_maps_url ?: $property->google_maps_url ?: ''));
        $payload = [
            'event' => 'stayloka.booking.confirmed',
            'property_id' => $property->id,
            'property_name' => $property->property_name,
            'owner_whatsapp' => $property->whatsapp_number,
            'booking_number' => $booking->booking_number,
            'guest_name' => $booking->guest_name,
            'guest_phone' => $booking->guest_phone,
            'guest_email' => $booking->guest_email,
            'unit_name' => $unit->name,
            'check_in_date' => $booking->check_in_date->toDateString(),
            'check_out_date' => $booking->check_out_date->toDateString(),
            'nights_count' => $booking->nights_count,
            'guests_count' => $booking->guests_count,
            'total_sen' => $booking->total_sen,
            'deposit_sen' => $booking->deposit_sen,
            'balance_sen' => $booking->balance_sen,
            'google_maps_url' => $mapsUrl !== '' ? $mapsUrl : null,
            'message' => $message,
        ];

        $body = json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $secret = (string) ($property->whatsapp_webhook_secret_encrypted ?: '');
        $headers = ['Content-Type' => 'application/json', 'Accept' => 'application/json'];
        if ($secret !== '') {
            $headers['X-StayLoka-Signature'] = hash_hmac('sha256', (string) $body, $secret);
        }

        try {
            $response = Http::withHeaders($headers)
                ->withBody((string) $body, 'application/json')
                ->timeout(8)
                ->post($webhookUrl);

            if ($response->successful()) {
                $booking->forceFill(['whatsapp_sent_at' => now()])->save();

                return true;
            }
        } catch (Throwable $e) {
            Log::warning('stayloka.whatsapp_webhook_failed', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }

        return false;
    }

    private function formatRm(int $sen): string
    {
        return 'RM'.number_format(max(0, $sen) / 100, 2, '.', '');
    }
}
