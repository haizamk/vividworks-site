<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
 * GOSME-D2-OD-01 / OD-02:
 * - New monthly period strictly starts on 1st at 00:00 MYT (Asia/Kuala_Lumpur).
 * - Final month-end bandwidth sync + OD-01 rollover scheduled on 1st at 00:15 MYT (OD-02-04).
 * - Daily disk reconciliation at 03:00 MYT.
 * Disabled by default (HOSTING_USAGE_SCHEDULER_ENABLED=false) until separate deployment approval.
 */
if ((bool) config('hosting-usage.scheduler_enabled', false)) {
    $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');

    if ((bool) config('hosting-usage.bandwidth_enabled', false)) {
        Schedule::command('hosting:sync-bandwidth --final-month-end')
            ->monthlyOn(1, '00:15')
            ->timezone($tz)
            ->withoutOverlapping();

        Schedule::command('hosting:sync-bandwidth')
            ->hourly()
            ->timezone($tz)
            ->withoutOverlapping();
    } else {
        Schedule::command('hosting:rollover-monthly-usage')
            ->monthlyOn(1, '00:00')
            ->timezone($tz)
            ->withoutOverlapping();
    }

    Schedule::command('hosting:reconcile-usage')
        ->dailyAt('03:00')
        ->timezone($tz)
        ->withoutOverlapping();
}

if ((bool) config('ai-routing.sweeper_enabled', false)) {
    Schedule::command('ai-routing:reconcile-expired')
        ->everyMinute()
        ->timezone((string) config('ai-routing.timezone', 'Asia/Kuala_Lumpur'))
        ->withoutOverlapping();
}

if ((bool) config('database-hosting.usage_poll_enabled', false)) {
    $gdhTz = (string) config('database-hosting.timezone', 'Asia/Kuala_Lumpur');

    Schedule::command('gdh:collect-usage')
        ->everyFifteenMinutes()
        ->timezone($gdhTz)
        ->withoutOverlapping();

    Schedule::command('gdh:health-check')
        ->everyFiveMinutes()
        ->timezone($gdhTz)
        ->withoutOverlapping();
}

Schedule::command('stayloka:expire-holds')
    ->everyMinute()
    ->timezone('Asia/Kuala_Lumpur')
    ->withoutOverlapping();
