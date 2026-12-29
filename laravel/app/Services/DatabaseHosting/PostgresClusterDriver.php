<?php

namespace App\Services\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseServer;
use InvalidArgumentException;
use PDO;
use RuntimeException;
use Throwable;

final class PostgresClusterDriver implements DatabaseClusterDriver
{
    private const IDENTIFIER_REGEX = '/^gdh_[a-z0-9_]{4,48}$/';

    public function pingServer(DatabaseServer $server): array
    {
        try {
            $pdo = $this->connect($server, 'postgres');
            $version = $pdo->query('SELECT version()')?->fetchColumn();

            return [
                'ok' => true,
                'version' => is_string($version) ? $version : null,
                'error' => null,
            ];
        } catch (Throwable $e) {
            return [
                'ok' => false,
                'version' => null,
                'error' => $e->getMessage(),
            ];
        }
    }

    public function createDatabaseAndRole(
        DatabaseServer $server,
        string $dbName,
        string $ownerRole,
        string $password,
        int $connectionLimit,
    ): void {
        $this->assertSafeIdentifier($dbName);
        $this->assertSafeIdentifier($ownerRole);
        $limit = max(1, min(100, $connectionLimit));

        $pdo = $this->connect($server, 'postgres');
        $quotedRole = $this->quoteIdentifier($ownerRole);
        $quotedDb = $this->quoteIdentifier($dbName);
        $quotedPass = $pdo->quote($password);

        $pdo->exec(sprintf(
            'CREATE ROLE %s WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT %d PASSWORD %s',
            $quotedRole,
            $limit,
            $quotedPass,
        ));

        try {
            $pdo->exec(sprintf('CREATE DATABASE %s OWNER %s', $quotedDb, $quotedRole));
            $pdo->exec(sprintf('REVOKE ALL ON DATABASE %s FROM PUBLIC', $quotedDb));
        } catch (Throwable $e) {
            $pdo->exec(sprintf('DROP ROLE IF EXISTS %s', $quotedRole));
            throw $e;
        }
    }

    public function rotateRolePassword(DatabaseServer $server, string $ownerRole, string $newPassword): void
    {
        $this->assertSafeIdentifier($ownerRole);
        $pdo = $this->connect($server, 'postgres');
        $pdo->exec(sprintf(
            'ALTER ROLE %s WITH PASSWORD %s',
            $this->quoteIdentifier($ownerRole),
            $pdo->quote($newPassword),
        ));
    }

    public function setDatabaseReadOnly(DatabaseServer $server, string $dbName, bool $readOnly): void
    {
        $this->assertSafeIdentifier($dbName);
        $pdo = $this->connect($server, 'postgres');
        $flag = $readOnly ? 'on' : 'off';
        $pdo->exec(sprintf(
            'ALTER DATABASE %s SET default_transaction_read_only = %s',
            $this->quoteIdentifier($dbName),
            $flag,
        ));
        if ($readOnly) {
            $this->terminateDatabaseSessions($pdo, $dbName);
        }
    }

    public function suspendRole(DatabaseServer $server, string $ownerRole): void
    {
        $this->assertSafeIdentifier($ownerRole);
        $pdo = $this->connect($server, 'postgres');
        $pdo->exec(sprintf('ALTER ROLE %s WITH NOLOGIN CONNECTION LIMIT 0', $this->quoteIdentifier($ownerRole)));
        $stmt = $pdo->prepare('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = :role AND pid <> pg_backend_pid()');
        $stmt->execute(['role' => $ownerRole]);
    }

    public function restoreRole(DatabaseServer $server, string $ownerRole, int $connectionLimit): void
    {
        $this->assertSafeIdentifier($ownerRole);
        $limit = max(1, min(100, $connectionLimit));
        $pdo = $this->connect($server, 'postgres');
        $pdo->exec(sprintf('ALTER ROLE %s WITH LOGIN CONNECTION LIMIT %d', $this->quoteIdentifier($ownerRole), $limit));
    }

    public function dropDatabaseAndRole(DatabaseServer $server, string $dbName, string $ownerRole): void
    {
        $this->assertSafeIdentifier($dbName);
        $this->assertSafeIdentifier($ownerRole);
        $pdo = $this->connect($server, 'postgres');
        $this->terminateDatabaseSessions($pdo, $dbName);
        $pdo->exec(sprintf('DROP DATABASE IF EXISTS %s', $this->quoteIdentifier($dbName)));
        $pdo->exec(sprintf('DROP ROLE IF EXISTS %s', $this->quoteIdentifier($ownerRole)));
    }

    public function measureServerDatabases(DatabaseServer $server): array
    {
        $pdo = $this->connect($server, 'postgres');
        $sql = <<<'SQL'
            SELECT
                d.datname,
                pg_database_size(d.datname) AS size_bytes,
                COALESCE(a.active_connections, 0) AS active_connections
            FROM pg_database d
            LEFT JOIN (
                SELECT datname, COUNT(*)::int AS active_connections
                FROM pg_stat_activity
                WHERE state IS NOT NULL
                GROUP BY datname
            ) a ON a.datname = d.datname
            WHERE NOT d.datistemplate
              AND d.datname LIKE 'gdh_%'
        SQL;

        $rows = $pdo->query($sql)?->fetchAll(PDO::FETCH_ASSOC) ?: [];
        $result = [];
        foreach ($rows as $row) {
            $name = (string) ($row['datname'] ?? '');
            if ($name === '') {
                continue;
            }
            $result[$name] = [
                'size_bytes' => (int) ($row['size_bytes'] ?? 0),
                'active_connections' => (int) ($row['active_connections'] ?? 0),
            ];
        }

        return $result;
    }

    private function connect(DatabaseServer $server, string $database): PDO
    {
        $password = (string) ($server->provisioner_password_encrypted ?? '');
        if ($password === '') {
            throw new RuntimeException('Database server provisioner credentials are not configured.');
        }

        $dsn = sprintf(
            'pgsql:host=%s;port=%d;dbname=%s;sslmode=require;connect_timeout=5',
            $server->private_host,
            $server->pg_port,
            $database,
        );

        return new PDO($dsn, $server->provisioner_user, $password, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    }

    private function terminateDatabaseSessions(PDO $pdo, string $dbName): void
    {
        $stmt = $pdo->prepare('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = :db AND pid <> pg_backend_pid()');
        $stmt->execute(['db' => $dbName]);
    }

    private function assertSafeIdentifier(string $identifier): void
    {
        if (preg_match(self::IDENTIFIER_REGEX, $identifier) !== 1) {
            throw new InvalidArgumentException("Unsafe PostgreSQL identifier: {$identifier}");
        }
    }

    private function quoteIdentifier(string $identifier): string
    {
        return '"'.str_replace('"', '""', $identifier).'"';
    }
}
