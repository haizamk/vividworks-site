<?php

namespace App\Console\Commands\DatabaseHosting;

use App\Services\DatabaseHosting\DatabaseUsageCollectorService;
use Illuminate\Console\Command;

class CollectDatabaseUsageCommand extends Command
{
    protected $signature = 'gdh:collect-usage';

    protected $description = 'Poll GDH PostgreSQL clusters for database storage/connection usage and apply quota enforcement.';

    public function handle(DatabaseUsageCollectorService $collector): int
    {
        $stats = $collector->collectAndEnforceAll();
        $this->info(sprintf(
            'GDH usage collected: servers=%d instances=%d read_only_enforced=%d read_only_lifted=%d',
            $stats['servers_polled'],
            $stats['instances_updated'],
            $stats['read_only_enforced'],
            $stats['read_only_lifted'],
        ));

        return self::SUCCESS;
    }
}
