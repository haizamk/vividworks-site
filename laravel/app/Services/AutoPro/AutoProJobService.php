<?php

namespace App\Services\AutoPro;

use App\Models\AutoPro\AutoProBlockedDate;
use App\Models\AutoPro\AutoProCustomer;
use App\Models\AutoPro\AutoProJob;
use App\Models\AutoPro\AutoProJobStatusLog;
use App\Models\AutoPro\AutoProQuotation;
use App\Models\AutoPro\AutoProQuotationItem;
use App\Models\AutoPro\AutoProServicePackage;
use App\Models\AutoPro\AutoProTimeSlot;
use App\Models\AutoPro\AutoProVehicle;
use App\Models\AutoPro\AutoProWorkshop;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final class AutoProJobService
{
    public const TIMEZONE = 'Asia/Kuala_Lumpur';

    public const ACTIVE_STATUSES = [
        'request_received',
        'confirmed',
        'vehicle_checked_in',
        'inspection_in_progress',
        'quote_prepared',
        'quote_approved',
        'repair_in_progress',
        'awaiting_parts',
        'final_inspection',
        'ready_for_pickup',
        'picked_up',
        'cancelled',
    ];

    public function normalizePlate(string $raw): string
    {
        return (string) preg_replace('/[^A-Z0-9]+/', '', strtoupper($raw));
    }

    public function normalizePhone(string $raw): string
    {
        $digits = preg_replace('/\D+/', '', $raw) ?? '';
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

    public function matchesPhoneLast4(?string $fullPhone, ?string $last4): bool
    {
        $stored = $this->normalizePhone((string) $fullPhone);
        $candidate = preg_replace('/\D+/', '', (string) $last4) ?? '';

        return strlen($stored) >= 4 && strlen($candidate) === 4 && str_ends_with($stored, $candidate);
    }

    /**
     * Live availability checking BOTH per-slot capacity AND workshop daily vehicle limit.
     *
     * @return array{blocked: bool, block_reason: ?string, max_daily_vehicles: int, daily_booked: int, daily_remaining: int, slots: list<array<string, mixed>>}
     */
    public function availabilityForDate(AutoProWorkshop $workshop, string $date): array
    {
        $blocked = AutoProBlockedDate::query()
            ->where('workshop_id', $workshop->id)
            ->where('blocked_date', $date)
            ->first();

        $slots = $workshop->timeSlots()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('start_time')
            ->get();

        $dailyBooked = AutoProJob::query()
            ->where('workshop_id', $workshop->id)
            ->where('preferred_date', $date)
            ->where('slot_locked', true)
            ->where('status', '!=', 'cancelled')
            ->count();

        $maxDaily = max(1, (int) ($workshop->max_daily_vehicles ?: 12));
        $dailyRemaining = max(0, $maxDaily - $dailyBooked);

        $counts = AutoProJob::query()
            ->where('workshop_id', $workshop->id)
            ->where('preferred_date', $date)
            ->where('slot_locked', true)
            ->where('status', '!=', 'cancelled')
            ->selectRaw('time_slot_id, COUNT(*) AS booked_jobs')
            ->groupBy('time_slot_id')
            ->pluck('booked_jobs', 'time_slot_id');

        $out = [];
        foreach ($slots as $slot) {
            $booked = (int) ($counts[$slot->id] ?? 0);
            $capacity = (int) $slot->capacity;
            $remaining = max(0, $capacity - $booked);
            $out[] = [
                'id' => $slot->id,
                'label' => $slot->label,
                'start_time' => $slot->start_time,
                'end_time' => $slot->end_time,
                'capacity' => $capacity,
                'booked_jobs' => $booked,
                'remaining' => $remaining,
                'available' => $blocked === null && $dailyRemaining > 0 && $remaining > 0,
            ];
        }

        return [
            'blocked' => $blocked !== null,
            'block_reason' => $blocked?->reason,
            'max_daily_vehicles' => $maxDaily,
            'daily_booked' => $dailyBooked,
            'daily_remaining' => $dailyRemaining,
            'slots' => $out,
        ];
    }

    /**
     * Atomically creates a booking/job with multi-vehicle customer upsert and hybrid confirmation.
     *
     * @param  array<string, mixed>  $input
     */
    public function createBooking(
        AutoProWorkshop $workshop,
        AutoProServicePackage $package,
        AutoProTimeSlot $slot,
        array $input,
    ): AutoProJob {
        $date = (string) $input['preferred_date'];
        $plateNormalized = $this->normalizePlate((string) $input['plate_number']);
        if (strlen($plateNormalized) < 2) {
            throw new RuntimeException('Nombor pendaftaran kenderaan tidak sah.', 422);
        }

        $phoneNormalized = $this->normalizePhone((string) $input['customer_phone']);
        if (strlen($phoneNormalized) < 8) {
            throw new RuntimeException('Nombor telefon / WhatsApp tidak sah.', 422);
        }

        $confirmMode = $package->confirmation_mode === 'auto_confirm' ? 'auto_confirm' : 'owner_approval';

        return DB::transaction(function () use (
            $workshop,
            $package,
            $slot,
            $input,
            $date,
            $plateNormalized,
            $phoneNormalized,
            $confirmMode,
        ): AutoProJob {
            $lockedWorkshop = AutoProWorkshop::query()->whereKey($workshop->id)->lockForUpdate()->firstOrFail();
            $lockedSlot = AutoProTimeSlot::query()->whereKey($slot->id)->lockForUpdate()->firstOrFail();

            $isBlocked = AutoProBlockedDate::query()
                ->where('workshop_id', $lockedWorkshop->id)
                ->where('blocked_date', $date)
                ->exists();
            if ($isBlocked) {
                throw new RuntimeException('Maaf, tarikh yang dipilih merupakan hari cuti / bengkel ditutup.', 422);
            }

            $slotLocked = false;
            $initialStatus = 'request_received';

            if ($confirmMode === 'auto_confirm') {
                $dailyBooked = AutoProJob::query()
                    ->where('workshop_id', $lockedWorkshop->id)
                    ->where('preferred_date', $date)
                    ->where('slot_locked', true)
                    ->where('status', '!=', 'cancelled')
                    ->count();
                if ($dailyBooked >= max(1, (int) $lockedWorkshop->max_daily_vehicles)) {
                    throw new RuntimeException('Maaf, kapasiti kenderaan harian bengkel pada tarikh ini sudah penuh.', 409);
                }

                $slotBooked = AutoProJob::query()
                    ->where('time_slot_id', $lockedSlot->id)
                    ->where('preferred_date', $date)
                    ->where('slot_locked', true)
                    ->where('status', '!=', 'cancelled')
                    ->count();
                if ($slotBooked >= (int) $lockedSlot->capacity) {
                    throw new RuntimeException('Maaf, slot masa ini sudah penuh. Sila pilih slot atau tarikh lain.', 409);
                }

                $slotLocked = true;
                $initialStatus = 'confirmed';
            }

            // Upsert customer (1 customer -> many vehicles)
            $customer = AutoProCustomer::query()->firstOrCreate(
                ['workshop_id' => $lockedWorkshop->id, 'phone_normalized' => $phoneNormalized],
                [
                    'name' => trim((string) $input['customer_name']),
                    'phone' => trim((string) $input['customer_phone']),
                    'email' => filled($input['customer_email'] ?? null) ? trim((string) $input['customer_email']) : null,
                ],
            );
            $customer->fill([
                'name' => trim((string) $input['customer_name']),
                'phone' => trim((string) $input['customer_phone']),
                'email' => filled($input['customer_email'] ?? null) ? trim((string) $input['customer_email']) : $customer->email,
            ])->save();

            $mileage = isset($input['mileage']) && $input['mileage'] !== '' && $input['mileage'] !== null
                ? max(0, (int) $input['mileage'])
                : null;

            // Upsert vehicle scoped to workshop + normalized plate
            $vehicle = AutoProVehicle::query()->firstOrCreate(
                ['workshop_id' => $lockedWorkshop->id, 'plate_normalized' => $plateNormalized],
                [
                    'customer_id' => $customer->id,
                    'plate_number' => strtoupper(trim((string) $input['plate_number'])),
                    'vehicle_type' => trim((string) ($input['vehicle_type'] ?? 'Kereta')),
                    'brand' => filled($input['brand'] ?? null) ? trim((string) $input['brand']) : null,
                    'model' => filled($input['model'] ?? null) ? trim((string) $input['model']) : null,
                    'year' => isset($input['year']) && $input['year'] ? (int) $input['year'] : null,
                    'engine_variant' => filled($input['engine_variant'] ?? null) ? trim((string) $input['engine_variant']) : null,
                    'latest_mileage' => $mileage,
                ],
            );
            $vehicle->fill([
                'customer_id' => $customer->id,
                'plate_number' => strtoupper(trim((string) $input['plate_number'])),
                'vehicle_type' => trim((string) ($input['vehicle_type'] ?? $vehicle->vehicle_type)),
                'brand' => filled($input['brand'] ?? null) ? trim((string) $input['brand']) : $vehicle->brand,
                'model' => filled($input['model'] ?? null) ? trim((string) $input['model']) : $vehicle->model,
                'latest_mileage' => $mileage !== null ? max((int) ($vehicle->latest_mileage ?? 0), $mileage) : $vehicle->latest_mileage,
            ])->save();

            $photoUrls = array_values(array_slice(
                array_filter(is_array($input['damage_photo_urls'] ?? null) ? $input['damage_photo_urls'] : [], 'is_string'),
                0,
                5,
            ));

            $job = AutoProJob::query()->create([
                'workshop_id' => $lockedWorkshop->id,
                'customer_id' => $customer->id,
                'vehicle_id' => $vehicle->id,
                'package_id' => $package->id,
                'time_slot_id' => $lockedSlot->id,
                'job_number' => $this->generateJobNumber(),
                'tracking_token' => Str::random(40),
                'preferred_date' => $date,
                'slot_label' => $lockedSlot->label,
                'confirmation_mode' => $confirmMode,
                'slot_locked' => $slotLocked,
                'status' => $initialStatus,
                'mileage_at_service' => $mileage,
                'problem_description' => filled($input['problem_description'] ?? null) ? trim((string) $input['problem_description']) : null,
                'damage_photo_urls' => $photoUrls === [] ? null : $photoUrls,
                'estimated_total_sen' => (int) $package->base_price_sen,
                'approved_total_sen' => 0,
                'payment_status' => 'unpaid',
            ]);

            AutoProJobStatusLog::query()->create([
                'job_id' => $job->id,
                'from_status' => null,
                'to_status' => 'request_received',
                'is_public' => true,
                'actor_type' => 'customer',
                'actor_name' => $customer->name,
                'note' => 'Permohonan tempahan kenderaan '.$vehicle->plate_number.' diterima.',
                'created_at' => now(),
            ]);

            if ($initialStatus === 'confirmed') {
                AutoProJobStatusLog::query()->create([
                    'job_id' => $job->id,
                    'from_status' => 'request_received',
                    'to_status' => 'confirmed',
                    'is_public' => true,
                    'actor_type' => 'system',
                    'actor_name' => 'Sistem AutoPro',
                    'note' => 'Slot servis berkala disahkan secara automatik dan dikunci dalam jadual.',
                    'created_at' => now(),
                ]);
            }

            return $job->load(['customer', 'vehicle', 'package', 'timeSlot', 'mechanic', 'bay', 'quotations.items', 'statusLogs']);
        });
    }

    /**
     * Updates status, mechanic/bay assignment, diagnosis notes, reschedule, or pay-at-workshop status.
     *
     * @param  array<string, mixed>  $payload
     */
    public function updateJob(AutoProJob $job, array $payload, string $actorName = 'Pemilik Bengkel'): AutoProJob
    {
        return DB::transaction(function () use ($job, $payload, $actorName): AutoProJob {
            /** @var AutoProJob $locked */
            $locked = AutoProJob::query()->whereKey($job->id)->lockForUpdate()->firstOrFail();
            $workshop = AutoProWorkshop::query()->whereKey($locked->workshop_id)->lockForUpdate()->firstOrFail();
            $from = $locked->status;

            if (array_key_exists('preferred_date', $payload) && filled($payload['preferred_date'])) {
                $locked->preferred_date = (string) $payload['preferred_date'];
            }
            if (array_key_exists('time_slot_id', $payload) && filled($payload['time_slot_id'])) {
                $newSlot = AutoProTimeSlot::query()
                    ->where('workshop_id', $workshop->id)
                    ->whereKey($payload['time_slot_id'])
                    ->lockForUpdate()
                    ->firstOrFail();
                $locked->time_slot_id = $newSlot->id;
                $locked->slot_label = $newSlot->label;
                $locked->slot_locked = false;
            }
            if (array_key_exists('mechanic_id', $payload)) {
                $locked->mechanic_id = filled($payload['mechanic_id']) ? (string) $payload['mechanic_id'] : null;
            }
            if (array_key_exists('bay_id', $payload)) {
                $locked->bay_id = filled($payload['bay_id']) ? (string) $payload['bay_id'] : null;
            }
            if (array_key_exists('diagnosis_notes', $payload)) {
                $locked->diagnosis_notes = filled($payload['diagnosis_notes']) ? trim((string) $payload['diagnosis_notes']) : null;
            }
            if (($payload['mark_paid'] ?? false) === true && $locked->payment_status !== 'paid') {
                $locked->payment_status = 'paid';
                $locked->paid_at = now();
            }

            $toStatus = isset($payload['status']) && in_array($payload['status'], self::ACTIVE_STATUSES, true)
                ? (string) $payload['status']
                : $from;

            $needsLock = in_array($toStatus, [
                'confirmed',
                'vehicle_checked_in',
                'inspection_in_progress',
                'repair_in_progress',
                'final_inspection',
            ], true);

            if ($needsLock && ! $locked->slot_locked && $locked->time_slot_id !== null) {
                $slot = AutoProTimeSlot::query()->whereKey($locked->time_slot_id)->lockForUpdate()->first();
                if ($slot !== null) {
                    $dateStr = $locked->preferred_date->toDateString();
                    $slotBooked = AutoProJob::query()
                        ->where('time_slot_id', $slot->id)
                        ->where('preferred_date', $dateStr)
                        ->where('slot_locked', true)
                        ->where('status', '!=', 'cancelled')
                        ->whereKeyNot($locked->id)
                        ->count();
                    if ($slotBooked >= (int) $slot->capacity) {
                        throw new RuntimeException('Slot masa pada tarikh ini sudah penuh. Sila tukar slot atau tarikh.', 409);
                    }
                    $dailyBooked = AutoProJob::query()
                        ->where('workshop_id', $workshop->id)
                        ->where('preferred_date', $dateStr)
                        ->where('slot_locked', true)
                        ->where('status', '!=', 'cancelled')
                        ->whereKeyNot($locked->id)
                        ->count();
                    if ($dailyBooked >= max(1, (int) $workshop->max_daily_vehicles)) {
                        throw new RuntimeException('Had kenderaan harian bengkel pada tarikh ini telah dicapai.', 409);
                    }
                    $locked->slot_locked = true;
                }
            }

            if ($toStatus === 'cancelled') {
                $locked->slot_locked = false;
            }
            if ($toStatus === 'picked_up' && $locked->completed_at === null) {
                $locked->completed_at = now();
            }

            $locked->status = $toStatus;
            $locked->save();

            if ($toStatus !== $from || filled($payload['note'] ?? null)) {
                AutoProJobStatusLog::query()->create([
                    'job_id' => $locked->id,
                    'from_status' => $from,
                    'to_status' => $toStatus,
                    'is_public' => (bool) ($payload['is_public'] ?? true),
                    'actor_type' => 'owner',
                    'actor_name' => $actorName,
                    'note' => filled($payload['note'] ?? null) ? trim((string) $payload['note']) : null,
                    'created_at' => now(),
                ]);
            }

            return $locked->fresh(['customer', 'vehicle', 'package', 'timeSlot', 'mechanic', 'bay', 'quotations.items', 'statusLogs']);
        });
    }

    /**
     * Creates a new versioned quotation (`v1`, `v2`, ...), superseding prior active quotes.
     *
     * @param  list<array{item_type: string, part_code?: ?string, label: string, qty: int, unit_price_sen: int}>  $items
     */
    public function createQuotationVersion(
        AutoProJob $job,
        array $items,
        ?string $validUntil,
        ?string $workshopNote,
        string $actorName = 'Pemilik Bengkel',
    ): AutoProQuotation {
        return DB::transaction(function () use ($job, $items, $validUntil, $workshopNote, $actorName): AutoProQuotation {
            $locked = AutoProJob::query()->whereKey($job->id)->lockForUpdate()->firstOrFail();

            $maxVersion = (int) AutoProQuotation::query()->where('job_id', $locked->id)->max('version_no');
            $nextVersion = $maxVersion + 1;

            AutoProQuotation::query()
                ->where('job_id', $locked->id)
                ->whereIn('status', ['draft', 'sent'])
                ->update(['status' => 'superseded', 'updated_at' => now()]);

            $resolvedValid = filled($validUntil)
                ? (string) $validUntil
                : CarbonImmutable::now(self::TIMEZONE)->addDays(3)->toDateString();

            $quote = AutoProQuotation::query()->create([
                'job_id' => $locked->id,
                'version_no' => $nextVersion,
                'status' => 'sent',
                'valid_until' => $resolvedValid,
                'total_sen' => 0,
                'workshop_note' => filled($workshopNote) ? trim((string) $workshopNote) : null,
                'sent_at' => now(),
            ]);

            $totalSen = 0;
            foreach (array_values($items) as $idx => $item) {
                $qty = max(1, (int) ($item['qty'] ?? 1));
                $unitPrice = max(0, (int) ($item['unit_price_sen'] ?? 0));
                $lineTotal = $qty * $unitPrice;
                $totalSen += $lineTotal;

                AutoProQuotationItem::query()->create([
                    'quotation_id' => $quote->id,
                    'item_type' => in_array($item['item_type'] ?? 'part', ['inspection', 'labour', 'part', 'addon'], true)
                        ? $item['item_type']
                        : 'part',
                    'part_code' => filled($item['part_code'] ?? null) ? trim((string) $item['part_code']) : null,
                    'label' => trim((string) $item['label']),
                    'qty' => $qty,
                    'unit_price_sen' => $unitPrice,
                    'line_total_sen' => $lineTotal,
                    'sort_order' => $idx,
                ]);
            }

            $quote->forceFill(['total_sen' => $totalSen])->save();
            $from = $locked->status;
            $locked->forceFill([
                'status' => 'quote_prepared',
                'estimated_total_sen' => $totalSen,
            ])->save();

            AutoProJobStatusLog::query()->create([
                'job_id' => $locked->id,
                'from_status' => $from,
                'to_status' => 'quote_prepared',
                'is_public' => true,
                'actor_type' => 'owner',
                'actor_name' => $actorName,
                'note' => "Sebut harga v{$nextVersion} dihantar (RM".number_format($totalSen / 100, 2).", sah sehingga {$resolvedValid}).",
                'created_at' => now(),
            ]);

            return $quote->fresh('items');
        });
    }

    public function decideQuotation(
        AutoProJob $job,
        string $decision,
        ?string $customerNote = null,
        string $decidedVia = 'tracking_link',
    ): AutoProQuotation {
        return DB::transaction(function () use ($job, $decision, $customerNote, $decidedVia): AutoProQuotation {
            $locked = AutoProJob::query()->whereKey($job->id)->lockForUpdate()->firstOrFail();
            $quote = AutoProQuotation::query()
                ->where('job_id', $locked->id)
                ->where('status', 'sent')
                ->orderByDesc('version_no')
                ->lockForUpdate()
                ->first();

            if ($quote === null) {
                throw new RuntimeException('Tiada sebut harga aktif untuk diluluskan.', 404);
            }

            if ($quote->valid_until !== null) {
                $end = CarbonImmutable::createFromFormat('!Y-m-d', $quote->valid_until->toDateString(), self::TIMEZONE)->endOfDay();
                if (CarbonImmutable::now(self::TIMEZONE)->greaterThan($end)) {
                    throw new RuntimeException('Tempoh sah sebut harga ini telah tamat. Sila hubungi bengkel untuk sebut harga baharu.', 422);
                }
            }

            $approved = $decision === 'approve';
            $quote->forceFill([
                'status' => $approved ? 'approved' : 'rejected',
                'customer_note' => filled($customerNote) ? trim((string) $customerNote) : null,
                'decided_at' => now(),
                'decided_via' => $decidedVia,
            ])->save();

            $from = $locked->status;
            $nextStatus = $approved ? 'quote_approved' : 'quote_prepared';
            $locked->forceFill([
                'status' => $nextStatus,
                'approved_total_sen' => $approved ? $quote->total_sen : $locked->approved_total_sen,
            ])->save();

            AutoProJobStatusLog::query()->create([
                'job_id' => $locked->id,
                'from_status' => $from,
                'to_status' => $nextStatus,
                'is_public' => true,
                'actor_type' => 'customer',
                'actor_name' => $locked->customer?->name ?? 'Pelanggan',
                'note' => $approved
                    ? "Pelanggan meluluskan sebut harga v{$quote->version_no} (RM".number_format(((int) $quote->total_sen) / 100, 2).').'
                    : "Pelanggan menolak / meminta semakan sebut harga v{$quote->version_no}.",
                'created_at' => now(),
            ]);

            return $quote->fresh('items');
        });
    }

    private function generateJobNumber(): string
    {
        $stamp = now(self::TIMEZONE)->format('ymd');

        return 'APG-'.$stamp.'-'.strtoupper(Str::random(4));
    }
}
