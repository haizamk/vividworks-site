<?php

namespace App\Http\Controllers\Api\AutoPro;

use App\Http\Controllers\Controller;
use App\Models\AutoPro\AutoProJob;
use App\Models\AutoPro\AutoProWorkshop;
use App\Models\SitePublication;
use App\Services\AutoPro\AutoProJobService;
use App\Services\AutoPro\AutoProWhatsAppService;
use App\Support\SitePublish\Cloudflare\CloudflarePublishApiClient;
use App\Support\SitePublish\Cloudflare\CloudflarePublishDeliveryConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class AutoProPublicController extends Controller
{
    private const ALLOWED_IMAGE_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function showWorkshop(string $slug): JsonResponse
    {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }

        return response()->json([
            'workshop' => [
                'workshop_name' => $ws->workshop_name,
                'tagline' => $ws->tagline ?: 'Bengkel Servis & Pembaikan Kereta',
                'logo_url' => $ws->logo_url,
                'primary_color' => $ws->primary_color ?: '#F06418',
                'hero_title' => $ws->hero_title ?: 'Pembaikan Kereta Lebih Mudah & Telus',
                'hero_subtitle' => $ws->hero_subtitle ?: 'Tempah pemeriksaan, dapatkan anggaran kos dan pantau status servis kenderaan anda.',
                'hero_image_url' => $ws->hero_image_url,
                'phone' => $ws->phone ?: $ws->whatsapp_number,
                'email' => $ws->email,
                'whatsapp_number' => $ws->whatsapp_number,
                'operating_days' => $ws->operating_days ?: 'Isnin – Sabtu',
                'operating_hours' => $ws->operating_hours ?: '9.00 pagi – 6.00 petang',
                'service_areas' => $ws->service_areas ?: 'Bandar dan kawasan sekitar',
                'max_daily_vehicles' => (int) ($ws->max_daily_vehicles ?: 12),
                'template_version' => $ws->template_version ?: '1.0',
            ],
            'categories' => $ws->categories()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug', 'description', 'image_url', 'icon_key']),
            'packages' => $ws->packages()->where('is_active', true)->orderBy('sort_order')->get(['id', 'category_id', 'name', 'slug', 'description', 'price_type', 'base_price_sen', 'estimated_minutes', 'confirmation_mode']),
            'slots' => $ws->timeSlots()->where('is_active', true)->orderBy('sort_order')->get(['id', 'label', 'start_time', 'end_time', 'capacity']),
        ]);
    }

    public function availability(Request $request, string $slug, AutoProJobService $service): JsonResponse
    {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }
        $validated = $request->validate(['date' => ['required', 'date_format:Y-m-d']]);

        return response()->json($service->availabilityForDate($ws, $validated['date']));
    }

    public function uploadDamagePhoto(
        Request $request,
        string $slug,
        CloudflarePublishApiClient $r2Client,
    ): JsonResponse {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }
        $request->validate(['file' => ['required', 'file', 'max:5120']]);

        $file = $request->file('file');
        $realPath = $file?->getRealPath();
        if (! $file || ! $realPath || ! is_readable($realPath)) {
            throw ValidationException::withMessages(['file' => ['Fail gambar tidak dapat dibaca.']]);
        }

        $info = @getimagesize($realPath);
        $mime = is_array($info) ? strtolower((string) ($info['mime'] ?? '')) : '';
        if (! isset(self::ALLOWED_IMAGE_EXTENSIONS[$mime])) {
            throw ValidationException::withMessages(['file' => ['Hanya gambar JPG, PNG atau WebP yang sah dibenarkan.']]);
        }

        if (! CloudflarePublishDeliveryConfig::configured()) {
            return response()->json(['message' => 'Storan gambar belum dikonfigurasi buat masa ini.'], 503);
        }

        $bytes = @file_get_contents($realPath);
        if ($bytes === false || $bytes === '') {
            throw ValidationException::withMessages(['file' => ['Fail gambar kosong atau rosak.']]);
        }

        $ext = self::ALLOWED_IMAGE_EXTENSIONS[$mime];
        $key = "autopro-damage/{$ws->tenant_id}/".Str::uuid().".{$ext}";

        try {
            $r2Client->putR2Object($key, $bytes, $mime);
        } catch (Throwable) {
            return response()->json(['message' => 'Gagal memuat naik gambar kerosakan.'], 502);
        }

        $publicBase = rtrim((string) config('ai-routing.r2_public_base_url', 'https://assets.gosme.my'), '/');

        return response()->json(['ok' => true, 'url' => $publicBase.'/'.$key], 201);
    }

    public function createBooking(
        Request $request,
        string $slug,
        AutoProJobService $service,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'package_id' => ['required', 'uuid'],
            'time_slot_id' => ['required', 'uuid'],
            'preferred_date' => ['required', 'date_format:Y-m-d'],
            'vehicle_type' => ['sometimes', 'string', 'max:48'],
            'brand' => ['nullable', 'string', 'max:80'],
            'model' => ['nullable', 'string', 'max:120'],
            'year' => ['nullable', 'integer', 'min:1970', 'max:2030'],
            'plate_number' => ['required', 'string', 'min:2', 'max:32'],
            'mileage' => ['nullable', 'integer', 'min:0', 'max:2000000'],
            'customer_name' => ['required', 'string', 'min:2', 'max:160'],
            'customer_phone' => ['required', 'string', 'min:8', 'max:40'],
            'customer_email' => ['nullable', 'email', 'max:180'],
            'problem_description' => ['nullable', 'string', 'max:1500'],
            'damage_photo_urls' => ['sometimes', 'nullable', 'array', 'max:5'],
            'damage_photo_urls.*' => ['url', 'max:2000'],
        ]);

        $pkg = $ws->packages()->where('is_active', true)->whereKey($validated['package_id'])->first();
        if ($pkg === null) {
            return response()->json(['message' => 'Pakej servis tidak ditemui.'], 404);
        }
        $slot = $ws->timeSlots()->where('is_active', true)->whereKey($validated['time_slot_id'])->first();
        if ($slot === null) {
            return response()->json(['message' => 'Slot masa tidak ditemui.'], 404);
        }

        try {
            $job = $service->createBooking($ws, $pkg, $slot, $validated);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 409 ? 409 : 422);
        }

        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $trackingUrl = $spaBase.'/autopro/'.$slug.'/jejak/'.$job->tracking_token;
        $event = $job->status === 'confirmed' ? 'confirmed' : 'request_received';
        $notif = $wa->dispatchJobNotification($ws, $job, $event, $trackingUrl);
        $ownerWaUrl = $wa->buildWhatsAppLink($ws->whatsapp_number, $notif['message']);

        return response()->json([
            'verified' => true,
            'job' => $this->serializeFullTracking($job),
            'tracking_url' => $trackingUrl,
            'whatsapp_url' => $ownerWaUrl,
            'notification_status' => $notif['status'],
        ], 201);
    }

    /**
     * PDPA-SAFE public lookup by plate OR `APG-...` reference.
     * - Without matching `phone_last4`: returns safe summary ONLY (no name, phone, pricing, or quote).
     * - With matching `phone_last4`: unlocks full tracking + versioned quote approval.
     */
    public function lookup(
        Request $request,
        string $slug,
        AutoProJobService $service,
    ): JsonResponse {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'query' => ['required', 'string', 'min:2', 'max:40'],
            'phone_last4' => ['nullable', 'string', 'max:10'],
        ]);

        $raw = strtoupper(trim($validated['query']));
        $plateNorm = $service->normalizePlate($raw);

        $job = $ws->jobs()
            ->with(['customer', 'vehicle', 'package', 'mechanic:id,name', 'bay:id,name', 'quotations.items', 'statusLogs' => static fn ($q) => $q->where('is_public', true)])
            ->where(static function ($q) use ($raw, $plateNorm): void {
                $q->whereRaw('UPPER(job_number) = ?', [$raw])
                    ->orWhereHas('vehicle', static fn ($vq) => $vq->where('plate_normalized', $plateNorm));
            })
            ->orderByDesc('created_at')
            ->first();

        if ($job === null) {
            return response()->json(['message' => 'Tiada rekod kenderaan atau tempahan ditemui.'], 404);
        }

        $last4 = trim((string) ($validated['phone_last4'] ?? ''));
        if ($last4 !== '' && $service->matchesPhoneLast4($job->customer?->phone, $last4)) {
            return response()->json([
                'verified' => true,
                'requires_phone_last4' => false,
                'job' => $this->serializeFullTracking($job),
            ]);
        }

        $errorHint = $last4 !== '' ? '4 digit terakhir nombor telefon tidak sepadan.' : null;

        return response()->json([
            'verified' => false,
            'requires_phone_last4' => true,
            'error_hint' => $errorHint,
            'summary' => $this->serializeSafeSummary($job),
        ]);
    }

    public function showTracking(string $slug, string $token, AutoProWhatsAppService $wa): JsonResponse
    {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }

        $job = $ws->jobs()
            ->with(['customer', 'vehicle', 'package', 'mechanic:id,name', 'bay:id,name', 'quotations.items', 'statusLogs' => static fn ($q) => $q->where('is_public', true)])
            ->where('tracking_token', $token)
            ->first();

        if ($job === null) {
            return response()->json(['message' => 'Rekod kenderaan tidak ditemui.'], 404);
        }

        $msg = "Halo {$ws->workshop_name}, saya ingin bertanya mengenai kenderaan {$job->vehicle?->plate_number} ({$job->job_number}).";

        return response()->json([
            'verified' => true,
            'job' => $this->serializeFullTracking($job),
            'whatsapp_url' => $wa->buildWhatsAppLink($ws->whatsapp_number, $msg),
        ]);
    }

    public function decideQuote(
        Request $request,
        string $slug,
        string $token,
        AutoProJobService $service,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $ws = $this->resolveWorkshopBySlug($slug);
        if ($ws === null) {
            return response()->json(['message' => 'Bengkel tidak ditemui.'], 404);
        }
        $job = $ws->jobs()->where('tracking_token', $token)->first();
        if ($job === null) {
            return response()->json(['message' => 'Rekod kenderaan tidak ditemui.'], 404);
        }

        $validated = $request->validate([
            'decision' => ['required', Rule::in(['approve', 'reject'])],
            'customer_note' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $quote = $service->decideQuotation($job, $validated['decision'], $validated['customer_note'] ?? null, 'tracking_link');
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 404 ? 404 : 422);
        }

        $fresh = $job->fresh(['customer', 'vehicle', 'package', 'mechanic:id,name', 'bay:id,name', 'quotations.items', 'statusLogs' => static fn ($q) => $q->where('is_public', true)]);
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $trackingUrl = $spaBase.'/autopro/'.$slug.'/jejak/'.$fresh->tracking_token;
        $wa->dispatchJobNotification($ws, $fresh, 'status_update', $trackingUrl, (int) $quote->total_sen, $ws->whatsapp_number);

        return response()->json([
            'verified' => true,
            'quotation' => $quote,
            'job' => $this->serializeFullTracking($fresh),
        ]);
    }

    private function resolveWorkshopBySlug(string $slug): ?AutoProWorkshop
    {
        $pub = SitePublication::query()
            ->where('slug', $slug)
            ->orWhere('slug', 'vw-'.$slug)
            ->first();

        if ($pub === null) {
            return null;
        }

        return AutoProWorkshop::query()
            ->where('project_id', $pub->project_id)
            ->where('status', 'active')
            ->first();
    }

    /**
     * Strictly PDPA-safe summary — ZERO owner name, ZERO phone, ZERO pricing/quotes.
     *
     * @return array<string, mixed>
     */
    private function serializeSafeSummary(AutoProJob $job): array
    {
        $step = AutoProWhatsAppService::STATUS_STEPS[$job->status] ?? 0;

        return [
            'job_number' => $job->job_number,
            'plate_number' => $job->vehicle?->plate_number ?? '-',
            'vehicle_label' => trim(($job->vehicle?->brand ?? '').' '.($job->vehicle?->model ?? '')) ?: ($job->vehicle?->vehicle_type ?? 'Kenderaan'),
            'service_name' => $job->package?->name ?? 'Servis & Pemeriksaan',
            'status' => $job->status,
            'status_label' => AutoProWhatsAppService::STATUS_LABELS[$job->status] ?? $job->status,
            'progress_percent' => $step > 0 ? min(100, (int) round(($step / 11) * 100)) : 0,
            'updated_at' => $job->updated_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeFullTracking(AutoProJob $job): array
    {
        $step = AutoProWhatsAppService::STATUS_STEPS[$job->status] ?? 0;

        return [
            'job_number' => $job->job_number,
            'tracking_token' => $job->tracking_token,
            'plate_number' => $job->vehicle?->plate_number ?? '-',
            'vehicle_label' => trim(($job->vehicle?->brand ?? '').' '.($job->vehicle?->model ?? '')) ?: ($job->vehicle?->vehicle_type ?? 'Kenderaan'),
            'vehicle_type' => $job->vehicle?->vehicle_type,
            'mileage_at_service' => $job->mileage_at_service,
            'service_name' => $job->package?->name ?? 'Servis & Pemeriksaan',
            'preferred_date' => $job->preferred_date->toDateString(),
            'slot_label' => $job->slot_label,
            'confirmation_mode' => $job->confirmation_mode,
            'status' => $job->status,
            'status_label' => AutoProWhatsAppService::STATUS_LABELS[$job->status] ?? $job->status,
            'progress_percent' => $step > 0 ? min(100, (int) round(($step / 11) * 100)) : 0,
            'payment_status' => $job->payment_status,
            'mechanic_name' => $job->mechanic?->name,
            'bay_name' => $job->bay?->name,
            'problem_description' => $job->problem_description,
            'diagnosis_notes' => $job->diagnosis_notes,
            'estimated_total_sen' => (int) $job->estimated_total_sen,
            'approved_total_sen' => (int) $job->approved_total_sen,
            'updated_at' => $job->updated_at?->toIso8601String(),
            'quotations' => $job->quotations->map(static fn ($q): array => [
                'id' => $q->id,
                'version_no' => (int) $q->version_no,
                'status' => $q->status,
                'valid_until' => $q->valid_until?->toDateString(),
                'total_sen' => (int) $q->total_sen,
                'workshop_note' => $q->workshop_note,
                'customer_note' => $q->customer_note,
                'decided_at' => $q->decided_at?->toIso8601String(),
                'items' => $q->items->map(static fn ($it): array => [
                    'id' => $it->id,
                    'item_type' => $it->item_type,
                    'part_code' => $it->part_code,
                    'label' => $it->label,
                    'qty' => (int) $it->qty,
                    'unit_price_sen' => (int) $it->unit_price_sen,
                    'line_total_sen' => (int) $it->line_total_sen,
                ])->values()->all(),
            ])->values()->all(),
            'status_logs' => $job->statusLogs->map(static fn ($l): array => [
                'id' => $l->id,
                'to_status' => $l->to_status,
                'to_status_label' => AutoProWhatsAppService::STATUS_LABELS[$l->to_status] ?? $l->to_status,
                'actor_name' => $l->actor_name,
                'note' => $l->note,
                'created_at' => $l->created_at?->toIso8601String(),
            ])->values()->all(),
        ];
    }
}
