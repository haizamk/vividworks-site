<?php

namespace App\Console\Commands;

use App\Services\Hosting\TenantBandwidthRolloverService;
use Illuminate\Console\Command;

class RolloverMonthlyHostingUsage extends Command
{
    protected $signature = 'hosting:rollover-monthly-usage {--tenant= : Optional single tenant UUID}';

    protected $description = 'Idempotently archive previous month usage and reset bandwidth to 0 (GOSME-D2-OD-01). Disk Space is never reset.';

    public function handle(TenantBandwidthRolloverService $service): int
    {
        $tenantId = $this->option('tenant');
        if (is_string($tenantId) && trim($tenantId) !== '') {
            $applied = $service->rolloverTenant(trim($tenantId));
            $this->info($applied
                ? "Rolled over tenant {$tenantId}."
                : "Skipped tenant {$tenantId} (already rolled over for closing period).");

            return self::SUCCESS;
        }

        $result = $service->rolloverAll();
        $this->info("Rollover complete: {$result['processed']} processed, {$result['skipped']} skipped.");

        return self::SUCCESS;
    }
}
