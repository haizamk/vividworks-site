<?php

namespace App\Services\StayLoka;

use App\Models\StayLoka\StayLokaBooking;
use App\Models\StayLoka\StayLokaPaymentLog;
use App\Models\StayLoka\StayLokaProperty;
use App\Models\StayLoka\StayLokaUnit;
use App\Models\StayLoka\StayLokaUnitNight;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

final class StayLokaBookingService
{
    public function __construct(
        private readonly StayLokaPricingService $pricing,
        private readonly StayLokaNotificationService $notifications,
    ) {}

    /**
     * Releases expired `pending_payment` holds and deletes their locked ledger rows.
     */
    public function expireStaleHolds(?string $unitId = null): int
    {
        return DB::transaction(function () use ($unitId): int {
            $query = StayLokaBooking::query()
                ->where('status', 'pending_payment')
                ->whereNotNull('hold_expires_at')
                ->where('hold_expires_at', '<', now());

            if ($unitId !== null) {
                $query->where('unit_id', $unitId);
            }

            $expired = $query->lockForUpdate()->get(['id']);
            if ($expired->isEmpty()) {
                return 0;
            }

            $ids = $expired->pluck('id')->all();

            StayLokaUnitNight::query()
                ->whereIn('booking_id', $ids)
                ->delete();

            StayLokaBooking::query()
                ->whereIn('id', $ids)
                ->update([
                    'status' => 'expired',
                    'updated_at' => now(),
                ]);

            return count($ids);
        });
    }

    /**
     * @return array{unavailable_dates: list<string>, blocked_reasons: array<string, string>, seasonal_rates: list<array<string, mixed>>}
     */
    public function availabilityForUnit(StayLokaUnit $unit, string $fromDate, string $toDate): array
    {
        $this->expireStaleHolds($unit->id);

        $nights = StayLokaUnitNight::query()
            ->where('unit_id', $unit->id)
            ->whereBetween('night_date', [$fromDate, $toDate])
            ->orderBy('night_date')
            ->get(['night_date', 'night_type', 'block_reason']);

        $unavailable = [];
        $reasons = [];
        foreach ($nights as $row) {
            $d = $row->night_date->toDateString();
            $unavailable[] = $d;
            $reasons[$d] = $row->night_type === 'owner_block'
                ? ($row->block_reason ?: 'Disekat Pemilik')
                : 'Sudah Ditempah';
        }

        $seasonal = $unit->seasonalRates()
            ->where('end_date', '>=', $fromDate)
            ->where('start_date', '<=', $toDate)
            ->orderBy('start_date')
            ->get(['id', 'label', 'start_date', 'end_date', 'nightly_rate_sen'])
            ->map(static fn ($sr): array => [
                'id' => $sr->id,
                'label' => $sr->label,
                'start_date' => $sr->start_date->toDateString(),
                'end_date' => $sr->end_date->toDateString(),
                'nightly_rate_sen' => (int) $sr->nightly_rate_sen,
            ])
            ->values()
            ->all();

        return [
            'unavailable_dates' => $unavailable,
            'blocked_reasons' => $reasons,
            'seasonal_rates' => $seasonal,
        ];
    }

    /**
     * Atomically locks unit + clears stale holds + reserves nights in `stayloka_unit_nights`.
     *
     * @param  array<string, mixed>  $input
     */
    public function createBooking(
        StayLokaProperty $property,
        StayLokaUnit $unit,
        array $input,
    ): StayLokaBooking {
        $adults = max(1, (int) ($input['adults_count'] ?? 1));
        $children = max(0, (int) ($input['children_count'] ?? 0));
        $guestsCount = $adults + $children;

        $quote = $this->pricing->quote(
            $property,
            $unit,
            (string) $input['check_in_date'],
            (string) $input['check_out_date'],
            $guestsCount,
        );

        $holdMinutes = max(5, min(60, (int) ($property->hold_minutes ?: 15)));
        $paymentMethod = in_array($input['payment_method'] ?? 'whatsapp', ['toyyibpay', 'billplz', 'whatsapp'], true)
            ? (string) $input['payment_method']
            : 'whatsapp';

        try {
            return DB::transaction(function () use (
                $property,
                $unit,
                $input,
                $adults,
                $children,
                $guestsCount,
                $quote,
                $holdMinutes,
                $paymentMethod,
            ): StayLokaBooking {
                // Serialize concurrent bookings targeting the same unit.
                StayLokaUnit::query()->whereKey($unit->id)->lockForUpdate()->firstOrFail();

                // Lazy expiry inside the same lock ensures immediately freed dates.
                $staleIds = StayLokaBooking::query()
                    ->where('unit_id', $unit->id)
                    ->where('status', 'pending_payment')
                    ->whereNotNull('hold_expires_at')
                    ->where('hold_expires_at', '<', now())
                    ->pluck('id')
                    ->all();

                if ($staleIds !== []) {
                    StayLokaUnitNight::query()->whereIn('booking_id', $staleIds)->delete();
                    StayLokaBooking::query()
                        ->whereIn('id', $staleIds)
                        ->update(['status' => 'expired', 'updated_at' => now()]);
                }

                $nightDates = array_column($quote['nights'], 'date');
                $existing = StayLokaUnitNight::query()
                    ->where('unit_id', $unit->id)
                    ->whereIn('night_date', $nightDates)
                    ->exists();

                if ($existing) {
                    throw new RuntimeException('Maaf, tarikh yang dipilih baru sahaja ditempah atau tidak tersedia.', 409);
                }

                $booking = StayLokaBooking::query()->create([
                    'property_id' => $property->id,
                    'unit_id' => $unit->id,
                    'booking_number' => $this->generateBookingNumber(),
                    'tracking_token' => Str::random(40),
                    'guest_name' => trim((string) $input['guest_name']),
                    'guest_phone' => trim((string) $input['guest_phone']),
                    'guest_email' => filled($input['guest_email'] ?? null) ? trim((string) $input['guest_email']) : null,
                    'adults_count' => $adults,
                    'children_count' => $children,
                    'guests_count' => $guestsCount,
                    'check_in_date' => (string) $input['check_in_date'],
                    'check_out_date' => (string) $input['check_out_date'],
                    'nights_count' => $quote['nights_count'],
                    'accommodation_sen' => $quote['accommodation_sen'],
                    'cleaning_fee_sen' => $quote['cleaning_fee_sen'],
                    'total_sen' => $quote['total_sen'],
                    'deposit_percent' => $quote['deposit_percent'],
                    'deposit_sen' => $quote['deposit_sen'],
                    'balance_sen' => $quote['balance_sen'],
                    'price_breakdown_json' => $quote,
                    'policy_accepted_at' => now(),
                    'status' => 'pending_payment',
                    'payment_method' => $paymentMethod,
                    'payment_status' => 'unpaid',
                    'hold_expires_at' => now()->addMinutes($holdMinutes),
                    'notes' => filled($input['notes'] ?? null) ? trim((string) $input['notes']) : null,
                ]);

                $rows = [];
                $nowTs = now();
                foreach ($quote['nights'] as $night) {
                    $rows[] = [
                        'id' => (string) Str::uuid(),
                        'property_id' => $property->id,
                        'unit_id' => $unit->id,
                        'night_date' => $night['date'],
                        'booking_id' => $booking->id,
                        'night_type' => 'booking',
                        'rate_sen' => $night['rate_sen'],
                        'block_reason' => null,
                        'created_at' => $nowTs,
                    ];
                }
                StayLokaUnitNight::query()->insert($rows);

                return $booking;
            });
        } catch (QueryException $e) {
            if (in_array((string) $e->getCode(), ['23000', '23505'], true)) {
                throw new RuntimeException('Maaf, tarikh yang dipilih baru sahaja ditempah oleh pelanggan lain.', 409);
            }
            throw $e;
        }
    }

    /**
     * Idempotent backend confirmation after verified FPX callback.
     * Safely detects late-payment conflicts instead of creating double-bookings.
     */
    public function confirmPaidBooking(
        StayLokaBooking $booking,
        string $reference,
        ?int $paidAmountSen = null,
        ?array $rawPayload = null,
    ): StayLokaBooking {
        $shouldNotify = false;

        $updated = DB::transaction(function () use (
            $booking,
            $reference,
            $paidAmountSen,
            $rawPayload,
            &$shouldNotify,
        ): StayLokaBooking {
            /** @var StayLokaBooking $locked */
            $locked = StayLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();
            StayLokaUnit::query()->whereKey($locked->unit_id)->lockForUpdate()->firstOrFail();

            StayLokaPaymentLog::query()->create([
                'booking_id' => $locked->id,
                'provider' => $locked->payment_method,
                'event_type' => 'callback_verified',
                'reference' => $reference,
                'amount_sen' => $paidAmountSen,
                'payload_json' => $rawPayload,
                'created_at' => now(),
            ]);

            if ($locked->payment_status === 'paid' && in_array($locked->status, ['confirmed', 'checked_in', 'completed'], true)) {
                return $locked;
            }

            // Guard against underpaid callbacks.
            if ($paidAmountSen !== null && $paidAmountSen < (int) $locked->deposit_sen) {
                StayLokaPaymentLog::query()->create([
                    'booking_id' => $locked->id,
                    'provider' => $locked->payment_method,
                    'event_type' => 'amount_mismatch',
                    'reference' => $reference,
                    'amount_sen' => $paidAmountSen,
                    'payload_json' => ['expected_deposit_sen' => (int) $locked->deposit_sen],
                    'created_at' => now(),
                ]);

                return $locked;
            }

            $breakdown = is_array($locked->price_breakdown_json) ? $locked->price_breakdown_json : [];
            $nightEntries = is_array($breakdown['nights'] ?? null) ? $breakdown['nights'] : [];
            $dates = array_column($nightEntries, 'date');

            $conflict = StayLokaUnitNight::query()
                ->where('unit_id', $locked->unit_id)
                ->whereIn('night_date', $dates)
                ->where(static function ($q) use ($locked): void {
                    $q->whereNull('booking_id')->orWhere('booking_id', '!=', $locked->id);
                })
                ->exists();

            if ($conflict) {
                $locked->forceFill([
                    'status' => 'paid_conflict_refund_required',
                    'payment_status' => 'paid',
                    'payment_reference' => $reference,
                    'paid_at' => now(),
                ])->save();

                return $locked;
            }

            // Re-acquire nights if hold previously expired but dates are still free.
            $existingOwn = StayLokaUnitNight::query()
                ->where('booking_id', $locked->id)
                ->pluck('night_date')
                ->map(static fn ($d): string => $d->toDateString())
                ->all();

            $toInsert = [];
            $nowTs = now();
            foreach ($nightEntries as $night) {
                if (! in_array($night['date'], $existingOwn, true)) {
                    $toInsert[] = [
                        'id' => (string) Str::uuid(),
                        'property_id' => $locked->property_id,
                        'unit_id' => $locked->unit_id,
                        'night_date' => $night['date'],
                        'booking_id' => $locked->id,
                        'night_type' => 'booking',
                        'rate_sen' => (int) ($night['rate_sen'] ?? 0),
                        'block_reason' => null,
                        'created_at' => $nowTs,
                    ];
                }
            }
            if ($toInsert !== []) {
                StayLokaUnitNight::query()->insert($toInsert);
            }

            $locked->forceFill([
                'status' => 'confirmed',
                'payment_status' => 'paid',
                'payment_reference' => $reference,
                'paid_at' => now(),
                'hold_expires_at' => null,
            ])->save();

            $shouldNotify = true;

            return $locked;
        });

        if ($shouldNotify) {
            $this->notifications->notifyConfirmedBooking($updated);
        }

        return $updated;
    }

    public function cancelBooking(StayLokaBooking $booking, ?string $reason = null): StayLokaBooking
    {
        return DB::transaction(function () use ($booking, $reason): StayLokaBooking {
            /** @var StayLokaBooking $locked */
            $locked = StayLokaBooking::query()->whereKey($booking->id)->lockForUpdate()->firstOrFail();

            StayLokaUnitNight::query()->where('booking_id', $locked->id)->delete();

            $notes = $locked->notes;
            if ($reason !== null && trim($reason) !== '') {
                $notes = trim(($notes ? $notes."\n" : '').'Batal: '.trim($reason));
            }

            $locked->forceFill([
                'status' => 'cancelled',
                'hold_expires_at' => null,
                'notes' => $notes,
            ])->save();

            return $locked;
        });
    }

    private function generateBookingNumber(): string
    {
        $stamp = now('Asia/Kuala_Lumpur')->format('ymd');

        return 'STY-'.$stamp.'-'.strtoupper(Str::random(4));
    }
}
