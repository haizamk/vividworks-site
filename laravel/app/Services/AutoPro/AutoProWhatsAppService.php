<?php

namespace App\Services\AutoPro;

use App\Models\AutoPro\AutoProJob;
use App\Models\AutoPro\AutoProNotificationLog;
use App\Models\AutoPro\AutoProWorkshop;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

final class AutoProWhatsAppService
{
    public const STATUS_LABELS = [
        'request_received' => 'Permohonan Diterima',
        'confirmed' => 'Tempahan Disahkan',
        'vehicle_checked_in' => 'Kenderaan Diterima di Bengkel',
        'inspection_in_progress' => 'Pemeriksaan Dilakukan',
        'quote_prepared' => 'Anggaran Kos Disediakan',
        'quote_approved' => 'Pelanggan Meluluskan Anggaran',
        'repair_in_progress' => 'Kerja Pembaikan Bermula',
        'awaiting_parts' => 'Menunggu Alat Ganti',
        'final_inspection' => 'Pemeriksaan Akhir',
        'ready_for_pickup' => 'Kenderaan Siap Diambil',
        'picked_up' => 'Kenderaan Telah Diambil',
        'cancelled' => 'Dibatalkan',
    ];

    public const STATUS_STEPS = [
        'request_received' => 1,
        'confirmed' => 2,
        'vehicle_checked_in' => 3,
        'inspection_in_progress' => 4,
        'quote_prepared' => 5,
        'quote_approved' => 6,
        'repair_in_progress' => 7,
        'awaiting_parts' => 8,
        'final_inspection' => 9,
        'ready_for_pickup' => 10,
        'picked_up' => 11,
        'cancelled' => 0,
    ];

    public const DEFAULT_TEMPLATES = [
        'request_received' => "Assalamualaikum {{nama}}, permohonan tempahan servis di {{bengkel}} telah diterima.\nNo. Rujukan: {{no_rujukan}}\nKenderaan: {{plat}}\nServis: {{servis}}\nTarikh: {{tarikh}}\nJejak status: {{pautan_tracking}}",
        'confirmed' => "Assalamualaikum {{nama}}, tempahan anda di {{bengkel}} telah DISAHKAN.\nNo. Rujukan: {{no_rujukan}}\nKenderaan: {{plat}}\nTarikh & Slot: {{tarikh}}\nJejak status: {{pautan_tracking}}",
        'inspection_reminder' => "Peringatan mesra {{nama}}: temujanji pemeriksaan kenderaan {{plat}} di {{bengkel}} dijadualkan pada {{tarikh}}.\nNo. Rujukan: {{no_rujukan}}\nJejak status: {{pautan_tracking}}",
        'quote_prepared' => "Assalamualaikum {{nama}}, anggaran kos pembaikan bagi kenderaan {{plat}} di {{bengkel}} telah siap.\nJumlah Anggaran: {{jumlah}}\nNo. Rujukan: {{no_rujukan}}\nSemak & luluskan di sini: {{pautan_tracking}}",
        'quote_approval_request' => "Tindakan diperlukan {{nama}}: sila semak dan luluskan sebut harga pembaikan kenderaan {{plat}} ({{jumlah}}) sebelum kerja pembaikan diteruskan.\nPautan kelulusan: {{pautan_tracking}}",
        'status_update' => "Kemaskini status {{bengkel}} bagi kenderaan {{plat}} ({{no_rujukan}}): {{status}}.\nPantau perkembangan penuh: {{pautan_tracking}}",
        'ready_for_pickup' => "Berita baik {{nama}}! Kenderaan {{plat}} anda di {{bengkel}} telah SIAP untuk diambil.\nNo. Rujukan: {{no_rujukan}}\nJumlah Akhir: {{jumlah}}\nBayaran dibuat di kaunter bengkel semasa pengambilan.\nStatus penuh: {{pautan_tracking}}",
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

    /**
     * @return array<string, string>
     */
    public function mergedTemplates(AutoProWorkshop $workshop): array
    {
        $custom = is_array($workshop->wa_templates_json) ? $workshop->wa_templates_json : [];
        $out = self::DEFAULT_TEMPLATES;
        foreach ($custom as $k => $v) {
            if (array_key_exists($k, $out) && is_string($v) && trim($v) !== '') {
                $out[$k] = trim($v);
            }
        }

        return $out;
    }

    public function buildMessage(
        AutoProWorkshop $workshop,
        AutoProJob $job,
        string $eventType,
        string $trackingUrl,
        ?int $quoteTotalSen = null,
    ): string {
        $templates = $this->mergedTemplates($workshop);
        $tpl = $templates[$eventType] ?? $templates['status_update'];

        $amountSen = $quoteTotalSen ?? ($job->approved_total_sen ?: $job->estimated_total_sen);
        $amountFormatted = $amountSen > 0 ? 'RM'.number_format(((int) $amountSen) / 100, 2) : 'Akan dimaklumkan';
        $tarikh = $job->preferred_date->toDateString().($job->slot_label ? ' · '.$job->slot_label : '');

        $vars = [
            'nama' => $job->customer?->name ?? 'Pelanggan',
            'bengkel' => $workshop->workshop_name ?: 'AutoPro Garage',
            'plat' => $job->vehicle?->plate_number ?? '-',
            'no_rujukan' => $job->job_number,
            'servis' => $job->package?->name ?? 'Servis & Pemeriksaan Kenderaan',
            'tarikh' => $tarikh,
            'status' => self::STATUS_LABELS[$job->status] ?? $job->status,
            'jumlah' => $amountFormatted,
            'pautan_tracking' => $trackingUrl,
        ];

        return (string) preg_replace_callback(
            '/\{\{\s*([a-z0-9_]+)\s*\}\}/i',
            static fn (array $m): string => (string) ($vars[strtolower($m[1])] ?? ''),
            $tpl,
        );
    }

    /**
     * Hybrid Pilihan 3 + BYO Fonnte dispatch.
     * STRICT: marks `confirmed_sent` ONLY when Fonnte returns HTTP 2xx AND JSON `status === true`.
     *
     * @return array{channel: string, status: string, whatsapp_url: ?string, message: string}
     */
    public function dispatchJobNotification(
        AutoProWorkshop $workshop,
        AutoProJob $job,
        string $eventType,
        string $trackingUrl,
        ?int $quoteTotalSen = null,
        ?string $overrideRecipientPhone = null,
    ): array {
        $recipient = $overrideRecipientPhone ?: ($job->customer?->phone ?? '');
        $message = $this->buildMessage($workshop, $job, $eventType, $trackingUrl, $quoteTotalSen);
        $waUrl = $this->buildWhatsAppLink($recipient, $message);
        $normalized = $this->normalizePhone($recipient);

        if ($workshop->whatsapp_enabled && $workshop->hasFonnteToken() && $normalized !== '') {
            $log = AutoProNotificationLog::query()->create([
                'workshop_id' => $workshop->id,
                'job_id' => $job->id,
                'channel' => 'fonnte',
                'event_type' => $eventType,
                'recipient' => $normalized,
                'status' => 'pending',
                'message_preview' => mb_substr($message, 0, 500),
                'created_at' => now(),
            ]);

            try {
                $response = Http::withHeaders([
                    'Authorization' => (string) $workshop->fonnte_token_encrypted,
                ])
                    ->asForm()
                    ->timeout(12)
                    ->post('https://api.fonnte.com/send', [
                        'target' => $normalized,
                        'message' => $message,
                        'countryCode' => '60',
                    ]);

                $json = $response->json();
                $ok = $response->successful() && is_array($json) && ($json['status'] ?? false) === true;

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

                    $this->sendOptionalEmail($workshop, $job, $eventType, $message);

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
                Log::warning('autopro.fonnte_dispatch_failed', [
                    'workshop_id' => $workshop->id,
                    'job_id' => $job->id,
                    'error' => $e->getMessage(),
                ]);
                $log->forceFill([
                    'status' => 'failed',
                    'error_message' => mb_substr($e->getMessage(), 0, 300),
                ])->save();
            }

            $this->sendOptionalEmail($workshop, $job, $eventType, $message);

            return [
                'channel' => 'fonnte',
                'status' => 'failed',
                'whatsapp_url' => $waUrl,
                'message' => $message,
            ];
        }

        AutoProNotificationLog::query()->create([
            'workshop_id' => $workshop->id,
            'job_id' => $job->id,
            'channel' => 'wa_me',
            'event_type' => $eventType,
            'recipient' => $normalized ?: (string) $recipient,
            'status' => 'manual_link',
            'message_preview' => mb_substr($message, 0, 500),
            'created_at' => now(),
        ]);

        $this->sendOptionalEmail($workshop, $job, $eventType, $message);

        return [
            'channel' => 'wa_me',
            'status' => 'manual_link',
            'whatsapp_url' => $waUrl,
            'message' => $message,
        ];
    }

    private function sendOptionalEmail(
        AutoProWorkshop $workshop,
        AutoProJob $job,
        string $eventType,
        string $message,
    ): void {
        $to = $eventType === 'request_received'
            ? ($workshop->notify_email ?: $workshop->email)
            : ($job->customer?->email);

        if (! filled($to) || ! filter_var($to, FILTER_VALIDATE_EMAIL)) {
            return;
        }

        try {
            $subject = "[{$workshop->workshop_name}] Kemas Kini Kenderaan {$job->job_number}";
            Mail::raw($message, static function ($mail) use ($to, $subject): void {
                $mail->to($to)->subject($subject);
            });
            AutoProNotificationLog::query()->create([
                'workshop_id' => $workshop->id,
                'job_id' => $job->id,
                'channel' => 'email',
                'event_type' => $eventType,
                'recipient' => mb_substr((string) $to, 0, 120),
                'status' => 'confirmed_sent',
                'message_preview' => mb_substr($message, 0, 500),
                'created_at' => now(),
            ]);
        } catch (Throwable $e) {
            Log::warning('autopro.email_notify_failed', [
                'job_id' => $job->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
