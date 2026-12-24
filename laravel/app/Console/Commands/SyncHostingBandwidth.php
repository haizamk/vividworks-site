<?php

namespace App\Console\Commands;

use App\Services\Hosting\Bandwidth\CloudflareBandwidthCollectorService;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;

class SyncHostingBandwidth extends Command
{
    protected $signature = 'hosting:sync-bandwidth
        {--date= : Optional MYT date (YYYY-MM-DD); defaults to today in Asia/Kuala_Lumpur}
        {--final-month-end : Run OD-02-04 month-end final sync (closing month) followed by OD-01 rollover}
        {--force : Allow manual staging execution when HOSTING_USAGE_BANDWIDTH_ENABLED=false}';

    protected $description = 'Sync customer *.gosme.my bandwidth from Cloudflare GraphQL (OD-02). Disabled by default.';

    public function handle(CloudflareBandwidthCollectorService $collector): int
    {
        if (! (bool) config('hosting-usage.bandwidth_enabled', false) && ! $this->option('force')) {
            $this->warn('Bandwidth collector is disabled (HOSTING_USAGE_BANDWIDTH_ENABLED=false). Use --force for manual staging runs.');

            return self::SUCCESS;
        }

        $tz = (string) config('hosting-usage.reset_timezone', 'Asia/Kuala_Lumpur');

        if ($this->option('final-month-end')) {
            $outcome = $collector->runMonthEndFinalSyncAndRollover(CarbonImmutable::now($tz));
            $rollover = $outcome['rollover'];
            $this->info(sprintf(
                'Month-end final sync status=%s run_id=%s rollover=%s',
                $outcome['status'],
                $outcome['sync_run_id'],
                $rollover === null ? 'ABORTED' : "{$rollover['processed']} processed, {$rollover['skipped']} skipped",
            ));

            return $outcome['status'] === 'SUCCESS' ? self::SUCCESS : self::FAILURE;
        }

        $dateOpt = $this->option('date');
        $targetDate = is_string($dateOpt) && trim($dateOpt) !== ''
            ? CarbonImmutable::createFromFormat('Y-m-d', trim($dateOpt), $tz)
            : CarbonImmutable::now($tz);

        $run = $collector->syncDate($targetDate, true, 'daily_sync');
        $this->info(sprintf(
            'Bandwidth sync date=%s status=%s hostnames=%d tenants=%d inserted=%d updated=%d skipped=%d unmapped=%d',
            $run->usage_date?->format('Y-m-d') ?? $targetDate->toDateString(),
            $run->status,
            $run->hostname_count,
            $run->tenant_count,
            $run->records_inserted,
            $run->records_updated,
            $run->records_skipped,
            $run->unmapped_records,
        ));

        return in_array($run->status, ['SUCCESS', 'SKIPPED'], true) ? self::SUCCESS : self::FAILURE;
    }
}
