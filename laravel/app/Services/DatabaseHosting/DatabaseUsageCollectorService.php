<?php

namespace App\Services\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseInstance;
use App\Models\DatabaseHosting\DatabaseServer;
use App\Models\DatabaseHosting\DatabaseUsage;

final class DatabaseUsageCollectorService
{
    public function __construct(
        private readonly DatabaseClusterDriver $driver,
        private readonly DatabaseQuotaResolver $quotaResolver,
    ) {}

    /** @return array{servers_polled: int, instances_updated: int, read_only_enforced: int, read_only_lifted: int} */
    public function collectAndEnforceAll(): array
    {
        $now = now()->toImmutable();
        $softWarn = (int) config('database-hosting.soft_warn_percent', 80);
        $criticalWarn = (int) config('database-hosting.critical_warn_percent', 95);
        $graceHours = (int) config('database-hosting.grace_hours', 48);

        $stats = [
            'servers_polled' => 0,
            'instances_updated' => 0,
            'read_only_enforced' => 0,
            'read_only_lifted' => 0,
        ];

        $servers = DatabaseServer::query()->where('status', 'active')->get();
        foreach ($servers as $server) {
            $stats['servers_polled']++;
            $measurements = $this->driver->measureServerDatabases($server);

            $instances = DatabaseInstance::query()
                ->where('server_id', $server->id)
                ->whereIn('status', ['active', 'read_only'])
                ->get();

            foreach ($instances as $instance) {
                if (isset($measurements[$instance->db_name])) {
                    $m = $measurements[$instance->db_name];
                    $instance->last_size_bytes = (int) $m['size_bytes'];
                    $instance->active_connections = (int) $m['active_connections'];
                    $instance->usage_measured_at = $now;
                    $instance->save();

                    DatabaseUsage::query()->create([
                        'tenant_id' => $instance->tenant_id,
                        'database_instance_id' => $instance->id,
                        'size_bytes' => $instance->last_size_bytes,
                        'active_connections' => $instance->active_connections,
                        'measured_at' => $now,
                    ]);

                    $stats['instances_updated']++;
                }
            }

            $byTenant = $instances->groupBy('tenant_id');
            foreach ($byTenant as $tenantId => $tenantInstances) {
                $quota = $this->quotaResolver->resolveForTenant((string) $tenantId);
                $totalUsed = (int) $tenantInstances->sum('last_size_bytes');
                $pct = $this->quotaResolver->computeUsagePercent($totalUsed, $quota['max_storage_bytes']);

                foreach ($tenantInstances as $instance) {
                    if ($pct >= 100.0) {
                        if ($instance->grace_until === null) {
                            $instance->grace_until = $now->addHours($graceHours);
                            $instance->enforcement_state = 'grace';
                            $instance->save();
                        } elseif ($now->greaterThanOrEqualTo($instance->grace_until) && $instance->status !== 'read_only') {
                            $this->driver->setDatabaseReadOnly($server, $instance->db_name, true);
                            $instance->status = 'read_only';
                            $instance->enforcement_state = 'read_only';
                            $instance->save();
                            $stats['read_only_enforced']++;
                        }
                    } else {
                        if ($instance->status === 'read_only') {
                            $this->driver->setDatabaseReadOnly($server, $instance->db_name, false);
                            $instance->status = 'active';
                            $stats['read_only_lifted']++;
                        }

                        $instance->grace_until = null;
                        $instance->enforcement_state = match (true) {
                            $pct >= $criticalWarn => 'critical',
                            $pct >= $softWarn => 'warning',
                            default => 'normal',
                        };
                        $instance->save();
                    }
                }
            }
        }

        return $stats;
    }
}
