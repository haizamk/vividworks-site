<?php

namespace App\Services\ServisLoka;

use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use App\Models\ServisLoka\ServisLokaWhatsAppLog;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

final class ServisLokaWhatsAppService
{
    public const STATUS_LABELS = [
        'request_received' => 'Permohonan Diterima',
        'awaiting_confirmation' => 'Menunggu Pengesahan',
        'confirmed' => 'Tempahan Disahkan',
        'awaiting_schedule' => 'Menunggu Jadual Juruteknik',
        'technician_en_route' => 'Juruteknik Dalam Perjalanan',
        'inspection_in_progress' => 'Pemeriksaan Sedang Dijalankan',
        'work_in_progress' => 'Kerja Sedang Dilakukan',
        'awaiting_parts' => 'Menunggu Alat Ganti',
        'awaiting_quote_approval' => 'Menunggu Kelulusan Sebut Harga',
        'completed' => 'Kerja Selesai',
        'cancelled' => 'Dibatalkan',
    ];

    public function normalizePhone(?string $phone): string
    {
        $digits = preg_replace('/\D+/', '', (string) $phone) ?? '';
        if ($digits === '') {
            return '';
        }
        if (str_starts_with($digits, '60')) {
            return $digits;
        }
        if (str_starts_with($digits, '0')) {
            return '6'.$digits;
        }

        return $digits;
    }

    public function buildWhatsAppLink(?string $phone, string $message): ?string
    {
        $digits = $this->normalizePhone($phone);
        if ($digits === '') {
            return null;
        }

        return 'https://wa.me/'.$digits.'?text='.rawurlencode($message);
    }

    public function buildMessage(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        string $eventType,
        string $trackingUrl,
        ?int $quoteTotalSen = null,
    ): string {
        $biz = $business->business_name ?: 'ServisLoka Aircond';
        $pkgName = $booking->package?->name ?? 'Servis Aircond';
        $statusLabel = self::STATUS_LABELS[$booking->status] ?? $booking->status;
        $amountSen = $quoteTotalSen ?? ($booking->final_total_sen ?: $booking->estimated_total_sen);
        $amountFormatted = 'RM'.number_format(((int) $amountSen) / 100, 2);

        $header = match ($eventType) {
            'confirmed' => "Assalamualaikum {$booking->customer_name}, tempahan servis aircond anda dengan {$biz} telah DISAHKAN.",
            'technician_en_route' => "Assalamualaikum {$booking->customer_name}, juruteknik {$biz} sedang dalam perjalanan ke lokasi anda.",
            'quote_sent' => "Assalamualaikum {$booking->customer_name}, sebut harga pembaikan daripada {$biz} sedia untuk semakan dan kelulusan anda.",
            'completed' => "Terima kasih {$booking->customer_name}! Kerja servis aircond oleh {$biz} telah selesai.",
            'rescheduled' => "Makluman {$booking->customer_name}, jadual tempahan servis anda dengan {$biz} telah dikemas kini.",
            default => "Assalamualaikum {$booking->customer_name}, permohonan servis aircond anda telah diterima oleh {$biz}.",
        };

        $lines = [
            $header,
            '',
            "No. Rujukan: {$booking->booking_number}",
            "Servis: {$pkgName}".($booking->unit_count > 1 ? " ({$booking->unit_count} unit)" : ''),
            'Tarikh & Slot: '.$booking->preferred_date->toDateString().($booking->slot_label ? " · {$booking->slot_label}" : ''),
        ];
        if (filled($booking->area)) {
            $lines[] = "Kawasan: {$booking->area}";
        }
        $lines[] = "Status Semasa: {$statusLabel}";
        if ($amountSen > 0) {
            $label = $quoteTotalSen !== null ? 'Jumlah Sebut Harga' : 'Anggaran Kos';
            $lines[] = "{$label}: {$amountFormatted}";
        }
        if ($trackingUrl !== '') {
            $lines[] = '';
            $lines[] = "Jejak status kerja secara langsung: {$trackingUrl}";
        }

        return implode("\n", $lines);
    }

    /**
     * Dispatches notification strictly following Pilihan 3:
     * - If business has a BYO Fonnte token configured -> POST https://api.fonnte.com/send.
     *   ONLY marks `confirmed_sent` when HTTP 2xx AND JSON `status === true`.
     * - Always returns a `wa.me` fallback link for 1-click manual sending.
     * - Optionally sends a clean email notice if customer/owner email is present.
     *
     * @return array{channel: string, status: string, whatsapp_url: ?string, message: string}
     */
    public function dispatchBookingNotification(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        string $eventType,
        string $trackingUrl,
        ?int $quoteTotalSen = null,
        ?string $overrideRecipientPhone = null,
    ): array {
        $recipient = $overrideRecipientPhone ?: $booking->customer_phone;
        $message = $this->buildMessage($business, $booking, $eventType, $trackingUrl, $quoteTotalSen);
        $waUrl = $this->buildWhatsAppLink($recipient, $message);
        $normalized = $this->normalizePhone($recipient);

        if ($business->whatsapp_enabled && $business->hasFonnteToken() && $normalized !== '') {
            $log = ServisLokaWhatsAppLog::query()->create([
                'business_id' => $business->id,
                'booking_id' => $booking->id,
                'channel' => 'fonnte',
                'event_type' => $eventType,
                'recipient_phone' => $normalized,
                'status' => 'pending',
                'message_preview' => mb_substr($message, 0, 500),
                'created_at' => now(),
            ]);

            try {
                $response = Http::withHeaders([
                    'Authorization' => (string) $business->fonnte_token_encrypted,
                ])
                    ->asForm()
                    ->timeout(12)
                    ->post('https://api.fonnte.com/send', [
                        'target' => $normalized,
                        'message' => $message,
                        'countryCode' => '60',
                    ]);

                $json = $response->json();
                $ok = $response->successful()
                    && is_array($json)
                    && ($json['status'] ?? false) === true;

                if ($ok) {
                    $providerId = null;
                    if (isset($json['id']) && is_array($json['id']) && isset($json['id'][0])) {
                        $providerId = (string) $json['id'][0];
                    } elseif (isset($json['id']) && is_scalar($json['id'])) {
                        $providerId = (string) $json['id'];
                    }

                    $log->forceFill([
                        'status' => 'confirmed_sent',
                        'provider_message_id' => $providerId,
                    ])->save();

                    $this->sendOptionalEmail($business, $booking, $eventType, $message);

                    return [
                        'channel' => 'fonnte',
                        'status' => 'confirmed_sent',
                        'whatsapp_url' => $waUrl,
                        'message' => $message,
                    ];
                }

                $reason = is_array($json) && isset($json['reason'])
                    ? (string) $json['reason']
                    : 'HTTP '.$response->status();

                $log->forceFill([
                    'status' => 'failed',
                    'error_message' => mb_substr($reason, 0, 300),
                ])->save();
            } catch (Throwable $e) {
                Log::warning('servisloka.fonnte_dispatch_failed', [
                    'business_id' => $business->id,
                    'booking_id' => $booking->id,
                    'error' => $e->getMessage(),
                ]);
                $log->forceFill([
                    'status' => 'failed',
                    'error_message' => mb_substr($e->getMessage(), 0, 300),
                ])->save();
            }

            $this->sendOptionalEmail($business, $booking, $eventType, $message);

            return [
                'channel' => 'fonnte',
                'status' => 'failed',
                'whatsapp_url' => $waUrl,
                'message' => $message,
            ];
        }

        // Default Pilihan 3: manual 1-click wa.me link (never claims confirmed_sent).
        ServisLokaWhatsAppLog::query()->create([
            'business_id' => $business->id,
            'booking_id' => $booking->id,
            'channel' => 'wa_me',
            'event_type' => $eventType,
            'recipient_phone' => $normalized ?: (string) $recipient,
            'status' => 'manual_link',
            'message_preview' => mb_substr($message, 0, 500),
            'created_at' => now(),
        ]);

        $this->sendOptionalEmail($business, $booking, $eventType, $message);

        return [
            'channel' => 'wa_me',
            'status' => 'manual_link',
            'whatsapp_url' => $waUrl,
            'message' => $message,
        ];
    }

    private function sendOptionalEmail(
        ServisLokaBusiness $business,
        ServisLokaBooking $booking,
        string $eventType,
        string $message,
    ): void {
        $to = $eventType === 'request_received'
            ? ($business->notify_email ?: $business->email)
            : $booking->customer_email;

        if (! filled($to) || ! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            $subject = "[{$business->business_name}] Kemas Kini Tempahan {$booking->booking_number}";
            Mail::raw($message, static function ($mail) use ($to, $subject): void {
                $mail->to($to)->subject($subject);
            });
            ServisLokaWhatsAppLog::query()->create([
                'business_id' => $business->id,
                'booking_id' => $booking->id,
                'channel' => 'email',
                'event_type' => $eventType,
                'recipient_phone' => mb_substr((string) $to, 0, 40),
                'status' => 'confirmed_sent',
                'message_preview' => mb_substr($message, 0, 500),
                'created_at' => now(),
            ]);
        } catch (Throwable $e) {
            Log::warning('servisloka.email_notify_failed', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
