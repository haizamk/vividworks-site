<?php

namespace App\Console\Commands;

use App\Services\Hosting\TenantDiskUsageService;
use Illuminate\Console\Command;

class ReconcileTenantHostingUsage extends Command
{
    protected $signature = 'hosting:reconcile-usage {--tenant= : Optional single tenant UUID}';

    protected $description = 'Reconcile actual SiteRelease (+ MediaAsset if available) disk usage bytes per tenant.';

    public function handle(TenantDiskUsageService $service): int
    {
        $tenantId = $this->option('tenant');
        if (is_string($tenantId) && trim($tenantId) !== '') {
            $row = $service->reconcileTenant(trim($tenantId));
            $this->info("Reconciled tenant {$row->tenant_id}: {$row->disk_used_bytes} bytes.");

            return self::SUCCESS;
        }

        $count = $service->reconcileAll();
        $this->info("Reconciled {$count} tenant(s).");

        return self::SUCCESS;
    }
}
