<?php

namespace App\Console\Commands;

use App\Services\StayLoka\StayLokaBookingService;
use Illuminate\Console\Command;

class StayLokaExpireHoldsCommand extends Command
{
    protected $signature = 'stayloka:expire-holds';

    protected $description = 'Release expired StayLoka pending_payment holds and free their locked dates';

    public function handle(StayLokaBookingService $bookings): int
    {
        $released = $bookings->expireStaleHolds();
        $this->info("Released {$released} expired StayLoka hold(s).");

        return self::SUCCESS;
    }
}
