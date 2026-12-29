<?php

namespace App\Console\Commands\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseServer;
use App\Services\DatabaseHosting\DatabaseProvisioningService;
use Illuminate\Console\Command;

class HealthCheckDatabaseServersCommand extends Command
{
    protected $signature = 'gdh:health-check';

    protected $description = 'Ping all non-draining GDH PostgreSQL servers and update their health status.';

    public function handle(DatabaseProvisioningService $provisioning): int
    {
        $servers = DatabaseServer::query()->whereIn('status', ['active', 'offline'])->get();
        $ok = 0;
        $fail = 0;

        foreach ($servers as $server) {
            $updated = $provisioning->healthCheckServer($server);
            if ($updated->status === 'active') {
                $ok++;
            } else {
                $fail++;
            }
        }

        $this->info("GDH health check complete: ok={$ok} fail={$fail}");

        return $fail === 0 ? self::SUCCESS : self::FAILURE;
    }
}
