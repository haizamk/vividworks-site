<?php

namespace App\Services\StayLoka;

use App\Models\StayLoka\StayLokaProperty;
use App\Models\StayLoka\StayLokaUnit;
use Carbon\CarbonImmutable;
use InvalidArgumentException;

final class StayLokaPricingService
{
    public const TIMEZONE = 'Asia/Kuala_Lumpur';

    /**
     * @return array{
     *   nights_count: int,
     *   nights: list<array{date: string, rate_type: string, rate_sen: int, label: string}>,
     *   weekday_nights: int,
     *   weekday_subtotal_sen: int,
     *   weekend_nights: int,
     *   weekend_subtotal_sen: int,
     *   seasonal_nights: int,
     *   seasonal_subtotal_sen: int,
     *   accommodation_sen: int,
     *   cleaning_fee_sen: int,
     *   total_sen: int,
     *   deposit_percent: int,
     *   deposit_sen: int,
     *   balance_sen: int
     * }
     */
    public function quote(
        StayLokaProperty $property,
        StayLokaUnit $unit,
        string $checkInDate,
        string $checkOutDate,
        int $guestsCount = 1,
    ): array {
        $checkIn = $this->parseDate($checkInDate, 'Tarikh check-in tidak sah.');
        $checkOut = $this->parseDate($checkOutDate, 'Tarikh check-out tidak sah.');

        if ($checkOut->lessThanOrEqualTo($checkIn)) {
            throw new InvalidArgumentException('Tarikh check-out mestilah selepas tarikh check-in.');
        }

        $today = CarbonImmutable::now(self::TIMEZONE)->startOfDay();
        $minAllowed = $today->addDays(max(0, (int) $property->min_lead_days));
        if ($checkIn->lessThan($minAllowed)) {
            throw new InvalidArgumentException('Tarikh check-in lebih awal daripada tempoh minimum tempahan.');
        }

        $maxAdvance = max(1, (int) ($property->max_advance_days ?: 180));
        if ($checkIn->greaterThan($today->addDays($maxAdvance))) {
            throw new InvalidArgumentException("Tempahan awal hanya dibuka sehingga {$maxAdvance} hari ke hadapan.");
        }

        $nightsCount = (int) $checkIn->diffInDays($checkOut);
        $minNights = max(1, (int) $unit->min_nights);
        if ($nightsCount < $minNights) {
            throw new InvalidArgumentException("Minimum penginapan bagi unit ini ialah {$minNights} malam.");
        }
        if ($nightsCount > 60) {
            throw new InvalidArgumentException('Tempoh penginapan maksimum bagi satu tempahan ialah 60 malam.');
        }

        if ($guestsCount < 1) {
            throw new InvalidArgumentException('Bilangan tetamu mestilah sekurang-kurangnya 1 orang.');
        }
        if ($guestsCount > (int) $unit->max_guests) {
            throw new InvalidArgumentException("Unit ini memuatkan maksimum {$unit->max_guests} orang tetamu.");
        }

        $seasonalRates = $unit->seasonalRates()
            ->where('end_date', '>=', $checkIn->toDateString())
            ->where('start_date', '<=', $checkOut->subDay()->toDateString())
            ->orderBy('start_date')
            ->get();

        $weekendDays = $property->weekendDays();
        $nights = [];
        $weekdayNights = 0;
        $weekdaySubtotal = 0;
        $weekendNights = 0;
        $weekendSubtotal = 0;
        $seasonalNights = 0;
        $seasonalSubtotal = 0;

        for ($i = 0; $i < $nightsCount; $i++) {
            $cursor = $checkIn->addDays($i);
            $dateStr = $cursor->toDateString();

            $matchedSeasonal = $seasonalRates->first(
                static fn ($sr): bool => $dateStr >= $sr->start_date->toDateString()
                    && $dateStr <= $sr->end_date->toDateString(),
            );

            if ($matchedSeasonal !== null) {
                $rateSen = max(0, (int) $matchedSeasonal->nightly_rate_sen);
                $nights[] = [
                    'date' => $dateStr,
                    'rate_type' => 'seasonal',
                    'rate_sen' => $rateSen,
                    'label' => (string) $matchedSeasonal->label,
                ];
                $seasonalNights++;
                $seasonalSubtotal += $rateSen;
            } elseif (in_array($cursor->dayOfWeek, $weekendDays, true)) {
                $rateSen = max(0, (int) $unit->weekend_rate_sen);
                $nights[] = [
                    'date' => $dateStr,
                    'rate_type' => 'weekend',
                    'rate_sen' => $rateSen,
                    'label' => 'Hujung Minggu',
                ];
                $weekendNights++;
                $weekendSubtotal += $rateSen;
            } else {
                $rateSen = max(0, (int) $unit->weekday_rate_sen);
                $nights[] = [
                    'date' => $dateStr,
                    'rate_type' => 'weekday',
                    'rate_sen' => $rateSen,
                    'label' => 'Hari Biasa',
                ];
                $weekdayNights++;
                $weekdaySubtotal += $rateSen;
            }
        }

        $accommodationSen = $weekdaySubtotal + $weekendSubtotal + $seasonalSubtotal;
        $cleaningFeeSen = max(0, (int) $unit->cleaning_fee_sen);
        $totalSen = $accommodationSen + $cleaningFeeSen;
        $depositPercent = min(100, max(0, (int) $property->deposit_percent));
        $depositSen = (int) round($totalSen * ($depositPercent / 100), 0, PHP_ROUND_HALF_UP);
        $balanceSen = $totalSen - $depositSen;

        return [
            'nights_count' => $nightsCount,
            'nights' => $nights,
            'weekday_nights' => $weekdayNights,
            'weekday_subtotal_sen' => $weekdaySubtotal,
            'weekend_nights' => $weekendNights,
            'weekend_subtotal_sen' => $weekendSubtotal,
            'seasonal_nights' => $seasonalNights,
            'seasonal_subtotal_sen' => $seasonalSubtotal,
            'accommodation_sen' => $accommodationSen,
            'cleaning_fee_sen' => $cleaningFeeSen,
            'total_sen' => $totalSen,
            'deposit_percent' => $depositPercent,
            'deposit_sen' => $depositSen,
            'balance_sen' => $balanceSen,
        ];
    }

    private function parseDate(string $value, string $errorMessage): CarbonImmutable
    {
        $clean = trim($value);
        if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', $clean)) {
            throw new InvalidArgumentException($errorMessage);
        }

        $dt = CarbonImmutable::createFromFormat('!Y-m-d', $clean, self::TIMEZONE);
        if (! $dt || $dt->toDateString() !== $clean) {
            throw new InvalidArgumentException($errorMessage);
        }

        return $dt;
    }
}
