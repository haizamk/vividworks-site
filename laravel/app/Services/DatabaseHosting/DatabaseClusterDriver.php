<?php

namespace App\Services\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseServer;

interface DatabaseClusterDriver
{
    /**
     * @return array{ok: bool, version: string|null, error: string|null}
     */
    public function pingServer(DatabaseServer $server): array;

    public function createDatabaseAndRole(
        DatabaseServer $server,
        string $dbName,
        string $ownerRole,
        string $password,
        int $connectionLimit,
    ): void;

    public function rotateRolePassword(DatabaseServer $server, string $ownerRole, string $newPassword): void;

    public function setDatabaseReadOnly(DatabaseServer $server, string $dbName, bool $readOnly): void;

    public function suspendRole(DatabaseServer $server, string $ownerRole): void;

    public function restoreRole(DatabaseServer $server, string $ownerRole, int $connectionLimit): void;

    public function dropDatabaseAndRole(DatabaseServer $server, string $dbName, string $ownerRole): void;

    /**
     * @return array<string, array{size_bytes: int, active_connections: int}>
     */
    public function measureServerDatabases(DatabaseServer $server): array;
}
