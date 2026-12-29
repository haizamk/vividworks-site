<?php

namespace App\Services\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseServer;

final class FakeClusterDriver implements DatabaseClusterDriver
{
    /** @var array<string, array{owner: string, password: string, connection_limit: int, read_only: bool, suspended: bool, size_bytes: int, active_connections: int}> */
    public array $databases = [];

    /** @var array<string, bool> */
    public array $serverReachability = [];

    public function reset(): void
    {
        $this->databases = [];
        $this->serverReachability = [];
    }

    public function setMeasuredSize(string $dbName, int $sizeBytes, int $activeConnections = 0): void
    {
        if (isset($this->databases[$dbName])) {
            $this->databases[$dbName]['size_bytes'] = $sizeBytes;
            $this->databases[$dbName]['active_connections'] = $activeConnections;
        }
    }

    public function pingServer(DatabaseServer $server): array
    {
        $ok = $this->serverReachability[$server->code] ?? true;

        return [
            'ok' => $ok,
            'version' => $ok ? 'PostgreSQL 18.7 (FakeClusterDriver)' : null,
            'error' => $ok ? null : 'Simulated unreachable server',
        ];
    }

    public function createDatabaseAndRole(
        DatabaseServer $server,
        string $dbName,
        string $ownerRole,
        string $password,
        int $connectionLimit,
    ): void {
        $this->databases[$dbName] = [
            'owner' => $ownerRole,
            'password' => $password,
            'connection_limit' => $connectionLimit,
            'read_only' => false,
            'suspended' => false,
            'size_bytes' => 0,
            'active_connections' => 0,
        ];
    }

    public function rotateRolePassword(DatabaseServer $server, string $ownerRole, string $newPassword): void
    {
        foreach ($this->databases as $dbName => $meta) {
            if ($meta['owner'] === $ownerRole) {
                $this->databases[$dbName]['password'] = $newPassword;
            }
        }
    }

    public function setDatabaseReadOnly(DatabaseServer $server, string $dbName, bool $readOnly): void
    {
        if (isset($this->databases[$dbName])) {
            $this->databases[$dbName]['read_only'] = $readOnly;
        }
    }

    public function suspendRole(DatabaseServer $server, string $ownerRole): void
    {
        foreach ($this->databases as $dbName => $meta) {
            if ($meta['owner'] === $ownerRole) {
                $this->databases[$dbName]['suspended'] = true;
            }
        }
    }

    public function restoreRole(DatabaseServer $server, string $ownerRole, int $connectionLimit): void
    {
        foreach ($this->databases as $dbName => $meta) {
            if ($meta['owner'] === $ownerRole) {
                $this->databases[$dbName]['suspended'] = false;
                $this->databases[$dbName]['connection_limit'] = $connectionLimit;
            }
        }
    }

    public function dropDatabaseAndRole(DatabaseServer $server, string $dbName, string $ownerRole): void
    {
        unset($this->databases[$dbName]);
    }

    public function measureServerDatabases(DatabaseServer $server): array
    {
        $out = [];
        foreach ($this->databases as $dbName => $meta) {
            $out[$dbName] = [
                'size_bytes' => $meta['size_bytes'],
                'active_connections' => $meta['active_connections'],
            ];
        }

        return $out;
    }
}
