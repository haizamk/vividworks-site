<?php

namespace App\Services\ServisLoka;

use App\Models\ServisLoka\ServisLokaBlockedDate;
use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use App\Models\ServisLoka\ServisLokaPackage;
use App\Models\ServisLoka\ServisLokaQuote;
use App\Models\ServisLoka\ServisLokaQuoteItem;
use App\Models\ServisLoka\ServisLokaStatusLog;
use App\Models\ServisLoka\ServisLokaTimeSlot;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final class ServisLokaBookingService
{
    public const TIMEZONE = 'Asia/Kuala_Lumpur';

    public const ACTIVE_STATUSES = [
        'request_received',
        'awaiting_confirmation',
        'confirmed',
        'awaiting_schedule',
        'technician_en_route',
        'inspection_in_progress',
        'work_in_progress',
        'awaiting_parts',
        'awaiting_quote_approval',
        'completed',
        'cancelled',
    ];

    /**
     * Returns live slot availability for a date (locked bookings count vs slot capacity).
     *
     * @return array{blocked: bool, block_reason: ?string, slots: list<array<string, mixed>>}
     */
    public function availabilityForDate(ServisLokaBusiness $business, string $date): array
    {
        $blocked = ServisLokaBlockedDate::query()
            ->where('business_id', $business->id)
            ->where('blocked_date', $date)
            ->first();

        $slots = $business->timeSlots()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('start_time')
            ->get();

        $counts = ServisLokaBooking::query()
            ->where('business_id', $business->id)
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
                'available' => $blocked === null && $remaining > 0,
            ];
        }

        return [
            'blocked' => $blocked !== null,
            'block_reason' => $blocked?->reason,
            'slots' => $out,
        ];
    }

    /**
     * Creates a ServisLoka booking using the hybrid confirmation model:
     * - Mod A (`auto_confirm`): locks slot inside `FOR UPDATE` if capacity remains.
     * - Mod B (`owner_approval`): records request with `slot_locked = false` and awaits owner review.
     *
     * @param  array<string, mixed>  $input
     */
    public function createBooking(
        ServisLokaBusiness $business,
        ServisLokaPackage $package,
        ServisLokaTimeSlot $slot,
        array $input,
    ): ServisLokaBooking {
        $date = (string) $input['preferred_date'];
        $unitCount = max(1, min(20, (int) ($input['unit_count'] ?? 1)));
        $travelFeeSen = max(0, (int) ($business->default_travel_fee_sen ?? 0));
        $estimatedSen = $package->price_type === 'inspection'
            ? ((int) $package->base_price_sen + $travelFeeSen)
            : (((int) $package->base_price_sen * $unitCount) + $travelFeeSen);

        $confirmMode = $package->confirmation_mode === 'owner_approval' ? 'owner_approval' : 'auto_confirm';
        $paymentMode = $package->payment_mode === 'fpx_prepay'
            && $business->online_payment_enabled
            && $business->hasPaymentCredentials()
            ? 'fpx_prepay'
            : 'pay_on_site';

        return DB::transaction(function () use (
            $business,
            $package,
            $slot,
            $input,
            $date,
            $unitCount,
            $travelFeeSen,
            $estimatedSen,
            $confirmMode,
            $paymentMode,
        ): ServisLokaBooking {
            // Serialize concurrent slot claims for this time slot.
            $lockedSlot = ServisLokaTimeSlot::query()->whereKey($slot->id)->lockForUpdate()->firstOrFail();

            $isBlocked = ServisLokaBlockedDate::query()
                ->where('business_id', $business->id)
                ->where('blocked_date', $date)
                ->exists();
            if ($isBlocked) {
                throw new RuntimeException('Maaf, tarikh yang dipilih sedang disekat / cuti operasi.', 422);
            }

            $slotLocked = false;
            $initialStatus = 'awaiting_confirmation';

            if ($confirmMode === 'auto_confirm') {
                $booked = ServisLokaBooking::query()
                    ->where('time_slot_id', $lockedSlot->id)
                    ->where('preferred_date', $date)
                    ->where('slot_locked', true)
                    ->where('status', '!=', 'cancelled')
                    ->count();

                if ($booked >= (int) $lockedSlot->capacity) {
                    throw new RuntimeException('Maaf, slot masa ini telah penuh. Sila pilih slot atau tarikh lain.', 409);
                }

                $slotLocked = true;
                $initialStatus = $paymentMode === 'fpx_prepay' ? 'awaiting_confirmation' : 'confirmed';
            }

            $photoUrls = array_values(array_slice(
                array_filter(is_array($input['damage_photo_urls'] ?? null) ? $input['damage_photo_urls'] : [], 'is_string'),
                0,
                5,
            ));

            $booking = ServisLokaBooking::query()->create([
                'business_id' => $business->id,
                'package_id' => $package->id,
                'time_slot_id' => $lockedSlot->id,
                'booking_number' => $this->generateBookingNumber(),
                'tracking_token' => Str::random(40),
                'customer_name' => trim((string) $input['customer_name']),
                'customer_phone' => trim((string) $input['customer_phone']),
                'customer_email' => filled($input['customer_email'] ?? null) ? trim((string) $input['customer_email']) : null,
                'service_address' => trim((string) $input['service_address']),
                'postcode' => filled($input['postcode'] ?? null) ? trim((string) $input['postcode']) : null,
                'area' => filled($input['area'] ?? null) ? trim((string) $input['area']) : null,
                'preferred_date' => $date,
                'slot_label' => $lockedSlot->label,
                'confirmation_mode' => $confirmMode,
                'slot_locked' => $slotLocked,
                'status' => $initialStatus,
                'payment_mode' => $paymentMode,
                'payment_status' => 'unpaid',
                'payment_provider' => $paymentMode === 'fpx_prepay' ? $business->payment_provider : null,
                'unit_count' => $unitCount,
                'ac_type' => filled($input['ac_type'] ?? null) ? trim((string) $input['ac_type']) : null,
                'ac_brand_model' => filled($input['ac_brand_model'] ?? null) ? trim((string) $input['ac_brand_model']) : null,
                'problem_description' => filled($input['problem_description'] ?? null) ? trim((string) $input['problem_description']) : null,
                'damage_photo_urls' => $photoUrls === [] ? null : $photoUrls,
                'customer_notes' => filled($input['customer_notes'] ?? null) ? trim((string) $input['customer_notes']) : null,
                'estimated_total_sen' => $estimatedSen,
                'travel_fee_sen' => $travelFeeSen,
                'final_total_sen' => 0,
            ]);

            ServisLokaStatusLog::query()->create([
                'booking_id' => $booking->id,
                'from_status' => null,
                'to_status' => 'request_received',
                'actor_type' => 'customer',
                'actor_name' => $booking->customer_name,
                'public_note' => 'Permohonan tempahan berjaya dihantar.',
                'created_at' => now(),
            ]);

            if ($initialStatus !== 'request_received') {
                ServisLokaStatusLog::query()->create([
                    'booking_id' => $booking->id,
                    'from_status' => 'request_received',
                    'to_status' => $initialStatus,
                    'actor_type' => 'system',
                    'actor_name' => 'Sistem ServisLoka',
                    'public_note' => $initialStatus === 'confirmed'
                        ? 'Slot disahkan secara automatik dan dikunci dalam jadual.'
                        : ($paymentMode === 'fpx_prepay'
                            ? 'Menunggu pengesahan pembayaran FPX.'
                            : 'Menunggu semakan dan pengesahan pemilik.'),
                    'created_at' => now(),
                ]);
            }

            return $booking->load(['package', 'timeSlot', 'statusLogs', 'quote.items']);
        });
    }

    /**
     * Owner status transition with strict slot locking when confirming Mod B requests.
     */
    public function updateStatus(
        ServisLokaBooking $booking,
        string $toStatus,
        ?string $publicNote = null,
        ?string $actorName = 'Pemilik',
        ?string $technicianName = null,
        ?string $preferredDate = null,
        ?string $timeSlotId = null,
    ): ServisLokaBooking {
        if (! in_array($toStatus, self::ACTIVE_STATUSES, true)) {
            throw new RuntimeException('Status kerja tidak sah.', 422);
        }

        return DB::transaction(function () use (
            $booking,
            $toStatus,
            $publicNote,
            $actorName,
            $technicianName,
            $preferredDate,
            $timeSlotId,
        ): ServisLokaBooking {
            /** @var ServisLokaBooking $locked */
            $locked = ServisLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();
            $from = $locked->status;

            if ($preferredDate !== null && $preferredDate !== '') {
                $locked->preferred_date = $preferredDate;
            }
            if ($timeSlotId !== null && $timeSlotId !== '') {
                $newSlot = ServisLokaTimeSlot::query()
                    ->where('business_id', $locked->business_id)
                    ->whereKey($timeSlotId)
                    ->lockForUpdate()
                    ->firstOrFail();
                $locked->time_slot_id = $newSlot->id;
                $locked->slot_label = $newSlot->label;
                $locked->slot_locked = false;
            }

            // Lock slot capacity when transitioning to confirmed/scheduled/en_route/work states.
            $needsSlotLock = in_array($toStatus, [
                'confirmed',
                'awaiting_schedule',
                'technician_en_route',
                'inspection_in_progress',
                'work_in_progress',
            ], true);

            if ($needsSlotLock && ! $locked->slot_locked && $locked->time_slot_id !== null) {
                $slot = ServisLokaTimeSlot::query()->whereKey($locked->time_slot_id)->lockForUpdate()->first();
                if ($slot !== null) {
                    $booked = ServisLokaBooking::query()
                        ->where('time_slot_id', $slot->id)
                        ->where('preferred_date', $locked->preferred_date->toDateString())
                        ->where('slot_locked', true)
                        ->where('status', '!=', 'cancelled')
                        ->whereKeyNot($locked->id)
                        ->count();
                    if ($booked >= (int) $slot->capacity) {
                        throw new RuntimeException('Slot masa pada tarikh ini sudah penuh. Sila tukar slot atau tarikh lain.', 409);
                    }
                    $locked->slot_locked = true;
                }
            }

            if ($toStatus === 'cancelled') {
                $locked->slot_locked = false;
            }
            if ($technicianName !== null) {
                $locked->assigned_technician = trim($technicianName) !== '' ? trim($technicianName) : null;
            }

            $locked->status = $toStatus;
            $locked->save();

            ServisLokaStatusLog::query()->create([
                'booking_id' => $locked->id,
                'from_status' => $from,
                'to_status' => $toStatus,
                'actor_type' => 'owner',
                'actor_name' => $actorName ?: 'Pemilik',
                'public_note' => filled($publicNote) ? trim((string) $publicNote) : null,
                'created_at' => now(),
            ]);

            return $locked->fresh(['package', 'timeSlot', 'statusLogs', 'quote.items']);
        });
    }

    /**
     * Upserts an itemized repair quote and transitions status to `awaiting_quote_approval`.
     *
     * @param  list<array{item_type: string, label: string, qty: int, unit_price_sen: int}>  $items
     */
    public function upsertQuote(
        ServisLokaBooking $booking,
        array $items,
        ?string $ownerNote = null,
        ?string $actorName = 'Pemilik',
    ): ServisLokaQuote {
        return DB::transaction(function () use ($booking, $items, $ownerNote, $actorName): ServisLokaQuote {
            $locked = ServisLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            $quote = ServisLokaQuote::query()->updateOrCreate(
                ['booking_id' => $locked->id],
                [
                    'status' => 'pending',
                    'owner_note' => filled($ownerNote) ? trim((string) $ownerNote) : null,
                    'customer_note' => null,
                    'sent_at' => now(),
                    'decided_at' => null,
                ],
            );

            $quote->items()->delete();
            $totalSen = 0;
            foreach (array_values($items) as $idx => $item) {
                $qty = max(1, (int) ($item['qty'] ?? 1));
                $unitPrice = max(0, (int) ($item['unit_price_sen'] ?? 0));
                $lineTotal = $qty * $unitPrice;
                $totalSen += $lineTotal;

                ServisLokaQuoteItem::query()->create([
                    'quote_id' => $quote->id,
                    'item_type' => in_array($item['item_type'] ?? 'part', ['package', 'inspection', 'travel', 'part', 'addon'], true)
                        ? $item['item_type']
                        : 'part',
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
                'status' => 'awaiting_quote_approval',
                'final_total_sen' => $totalSen,
            ])->save();

            ServisLokaStatusLog::query()->create([
                'booking_id' => $locked->id,
                'from_status' => $from,
                'to_status' => 'awaiting_quote_approval',
                'actor_type' => 'owner',
                'actor_name' => $actorName ?: 'Pemilik',
                'public_note' => 'Sebut harga pembaikan dihantar (RM'.number_format($totalSen / 100, 2).'). Menunggu kelulusan pelanggan.',
                'created_at' => now(),
            ]);

            return $quote->fresh('items');
        });
    }

    public function decideQuote(
        ServisLokaBooking $booking,
        string $decision,
        ?string $customerNote = null,
    ): ServisLokaQuote {
        return DB::transaction(function () use ($booking, $decision, $customerNote): ServisLokaQuote {
            $locked = ServisLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();
            $quote = ServisLokaQuote::query()->where('booking_id', $locked->id)->lockForUpdate()->first();
            if ($quote === null) {
                throw new RuntimeException('Tiada sebut harga untuk diluluskan.', 404);
            }

            $approved = $decision === 'approve';
            $quote->forceFill([
                'status' => $approved ? 'approved' : 'rejected',
                'customer_note' => filled($customerNote) ? trim((string) $customerNote) : null,
                'decided_at' => now(),
            ])->save();

            $from = $locked->status;
            $nextStatus = $approved ? 'work_in_progress' : 'awaiting_confirmation';
            $locked->forceFill([
                'status' => $nextStatus,
                'final_total_sen' => $approved ? $quote->total_sen : $locked->estimated_total_sen,
            ])->save();

            ServisLokaStatusLog::query()->create([
                'booking_id' => $locked->id,
                'from_status' => $from,
                'to_status' => $nextStatus,
                'actor_type' => 'customer',
                'actor_name' => $locked->customer_name,
                'public_note' => $approved
                    ? 'Pelanggan meluluskan sebut harga RM'.number_format(((int) $quote->total_sen) / 100, 2).'.'
                    : 'Pelanggan meminta semakan semula / menolak sebut harga.',
                'created_at' => now(),
            ]);

            return $quote->fresh('items');
        });
    }

    public function markPaid(ServisLokaBooking $booking, string $reference, ?int $paidAmountSen = null): ServisLokaBooking
    {
        return DB::transaction(function () use ($booking, $reference, $paidAmountSen): ServisLokaBooking {
            $locked = ServisLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();
            if ($locked->payment_status === 'paid') {
                return $locked;
            }

            $expectedSen = (int) ($locked->final_total_sen > 0 ? $locked->final_total_sen : $locked->estimated_total_sen);
            if ($paidAmountSen !== null && $paidAmountSen < $expectedSen) {
                return $locked;
            }

            $from = $locked->status;
            $next = $from === 'awaiting_confirmation' && $locked->confirmation_mode === 'auto_confirm'
                ? 'confirmed'
                : $from;

            $locked->forceFill([
                'payment_status' => 'paid',
                'payment_reference' => $reference,
                'paid_at' => now(),
                'status' => $next,
            ])->save();

            ServisLokaStatusLog::query()->create([
                'booking_id' => $locked->id,
                'from_status' => $from,
                'to_status' => $next,
                'actor_type' => 'system',
                'actor_name' => 'Pengesahan FPX',
                'public_note' => 'Bayaran FPX disahkan melalui backend (Rujukan: '.$reference.').',
                'created_at' => now(),
            ]);

            return $locked->fresh(['package', 'timeSlot', 'statusLogs', 'quote.items']);
        });
    }

    public function maskAddress(?string $address, ?string $area, ?string $postcode): string
    {
        $suffix = trim(implode(' ', array_filter([trim((string) $postcode), trim((string) $area)])));
        $raw = trim((string) $address);
        if ($raw === '') {
            return $suffix !== '' ? $suffix : 'Alamat dirahsiakan';
        }
        $prefix = preg_match('/^(?:no\.?\s*\d|\d)/i', $raw) ? 'No. ***, ***' : 'Alamat ***';

        return $suffix !== '' ? "{$prefix} · {$suffix}" : $prefix;
    }

    private function generateBookingNumber(): string
    {
        $stamp = now(self::TIMEZONE)->format('ymd');

        return 'SLK-'.$stamp.'-'.strtoupper(Str::random(4));
    }
}
