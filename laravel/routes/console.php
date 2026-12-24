<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * GOSME-D2-OD-01: Uniform monthly bandwidth reset on 1st of month at 00:00 MYT (UTC+8)
 * and daily disk usage reconciliation.
 * Disabled by default (HOSTING_USAGE_SCHEDULER_ENABLED=false) until separate deployment approval.
 */
if ((bool) config('hosting-usage.scheduler_enabled', false)) {
    $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');

    Schedule::command('hosting:rollover-monthly-usage')
        ->monthlyOn(1, '00:00')
        ->timezone($tz)
        ->withoutOverlapping();

    Schedule::command('hosting:reconcile-usage')
        ->dailyAt('03:00')
        ->timezone($tz)
        ->withoutOverlapping();
}
