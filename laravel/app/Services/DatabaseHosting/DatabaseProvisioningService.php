<?php

namespace App\Services\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseCredential;
use App\Models\DatabaseHosting\DatabaseInstance;
use App\Models\DatabaseHosting\DatabaseOperation;
use App\Models\DatabaseHosting\DatabaseQuota;
use App\Models\DatabaseHosting\DatabaseServer;
use App\Models\PlatformAuditEvent;
use App\Models\Tenant;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;
use Throwable;

final class DatabaseProvisioningService
{
    public function __construct(
        private readonly DatabaseClusterDriver $driver,
        private readonly DatabaseQuotaResolver $quotaResolver,
    ) {}

    /** @param array<string, mixed> $data */
    public function registerServer(array $data, string $actorUserId): DatabaseServer
    {
        $server = DatabaseServer::query()->create([
            'code' => (string) $data['code'],
            'name' => (string) $data['name'],
            'region' => (string) ($data['region'] ?? 'ap-southeast-sgp'),
            'engine' => 'postgresql',
            'engine_version' => (string) ($data['engine_version'] ?? '18'),
            'private_host' => (string) $data['private_host'],
            'public_host' => isset($data['public_host']) ? (string) $data['public_host'] : null,
            'pg_port' => (int) ($data['pg_port'] ?? 5432),
            'pgbouncer_tx_port' => (int) ($data['pgbouncer_tx_port'] ?? config('database-hosting.default_pgbouncer_tx_port', 6432)),
            'pgbouncer_session_port' => (int) ($data['pgbouncer_session_port'] ?? config('database-hosting.default_pgbouncer_session_port', 6433)),
            'provisioner_user' => (string) ($data['provisioner_user'] ?? 'gdh_provisioner'),
            'provisioner_password_encrypted' => isset($data['provisioner_password']) ? (string) $data['provisioner_password'] : null,
            'max_databases' => (int) ($data['max_databases'] ?? 250),
            'max_storage_bytes' => (int) ($data['max_storage_bytes'] ?? 80 * 1024 * 1024 * 1024),
            'status' => (string) ($data['status'] ?? 'active'),
        ]);

        $this->recordAudit($actorUserId, 'gdh.server.registered', 'database_server', $server->id, [
            'code' => $server->code,
            'region' => $server->region,
        ]);

        return $server;
    }

    public function healthCheckServer(DatabaseServer $server, ?string $actorUserId = null): DatabaseServer
    {
        $result = $this->driver->pingServer($server);
        $server->health_checked_at = now()->toImmutable();
        $server->last_health_error = $result['ok'] ? null : ($result['error'] ?? 'Health check failed');
        if (! $result['ok']) {
            $server->status = 'offline';
        } elseif ($server->status === 'offline') {
            $server->status = 'active';
        }
        $server->save();

        if ($actorUserId !== null) {
            $this->recordAudit($actorUserId, 'gdh.server.health_check', 'database_server', $server->id, [
                'ok' => $result['ok'],
                'version' => $result['version'],
            ]);
        }

        return $server;
    }

    /**
     * @return array{instance: DatabaseInstance, credential: DatabaseCredential, connection: array<string, mixed>}
     */
    public function createDatabase(
        Tenant $tenant,
        string $displayName,
        string $actorUserId,
        ?string $projectId = null,
        ?string $idempotencyKey = null,
    ): array {
        if ($idempotencyKey !== null && $idempotencyKey !== '') {
            $existing = DatabaseInstance::query()
                ->where('tenant_id', $tenant->id)
                ->where('idempotency_key', $idempotencyKey)
                ->whereNotIn('status', ['deleted'])
                ->with(['server', 'activeOwnerCredential'])
                ->first();

            if ($existing !== null && $existing->activeOwnerCredential !== null) {
                return [
                    'instance' => $existing,
                    'credential' => $existing->activeOwnerCredential,
                    'connection' => $this->buildConnectionInfo($existing, $existing->activeOwnerCredential),
                ];
            }
        }

        $quota = $this->quotaResolver->resolveForTenant($tenant->id);
        if ($quota['max_databases'] <= 0 || $quota['max_storage_bytes'] <= 0) {
            throw new AccessDeniedHttpException('Pelan semasa anda tidak menyokong GOSME Database Hosting. Sila naik taraf kepada pelan Grow atau lebih tinggi.');
        }

        $op = null;
        $password = Str::password(32, true, true, false, false);

        [$instance, $credential, $server] = DB::transaction(function () use ($tenant, $displayName, $actorUserId, $projectId, $idempotencyKey, $quota, $password, &$op): array {
            $activeCount = DatabaseInstance::query()
                ->where('tenant_id', $tenant->id)
                ->whereNotIn('status', ['deleted', 'deleting', 'failed'])
                ->lockForUpdate()
                ->count();

            if ($activeCount >= $quota['max_databases']) {
                throw new UnprocessableEntityHttpException('Had maksimum bilangan database untuk pelan anda telah dicapai.');
            }

            $server = DatabaseServer::query()
                ->where('status', 'active')
                ->orderBy('created_at')
                ->lockForUpdate()
                ->first();

            if ($server === null) {
                throw new UnprocessableEntityHttpException('Tiada pelayan database GDH aktif tersedia buat masa ini.');
            }

            $short = strtolower(Str::random(12));
            $dbName = 'gdh_db_'.$short;
            $ownerRole = 'gdh_u_'.$short;

            $instance = DatabaseInstance::query()->create([
                'tenant_id' => $tenant->id,
                'project_id' => $projectId,
                'server_id' => $server->id,
                'display_name' => $displayName,
                'db_name' => $dbName,
                'owner_role' => $ownerRole,
                'idempotency_key' => $idempotencyKey,
                'engine_version' => $server->engine_version,
                'status' => 'provisioning',
                'enforcement_state' => 'normal',
            ]);

            $credential = DatabaseCredential::query()->create([
                'database_instance_id' => $instance->id,
                'username' => $ownerRole,
                'password_encrypted' => $password,
                'role_type' => 'owner',
                'connection_limit' => max(1, $quota['max_connections_per_db']),
            ]);

            $op = DatabaseOperation::query()->create([
                'tenant_id' => $tenant->id,
                'server_id' => $server->id,
                'database_instance_id' => $instance->id,
                'actor_user_id' => $actorUserId,
                'operation' => 'create',
                'idempotency_key' => $idempotencyKey,
                'status' => 'pending',
                'started_at' => now()->toImmutable(),
            ]);

            return [$instance, $credential, $server];
        });

        try {
            $this->driver->createDatabaseAndRole(
                $server,
                $instance->db_name,
                $instance->owner_role,
                $password,
                $credential->connection_limit,
            );

            $instance->status = 'active';
            $instance->save();

            $op?->update([
                'status' => 'completed',
                'completed_at' => now()->toImmutable(),
            ]);

            $this->recordAudit($actorUserId, 'gdh.database.created', 'database_instance', $instance->id, [
                'tenant_id' => $tenant->id,
                'db_name' => $instance->db_name,
                'server_code' => $server->code,
            ]);
        } catch (Throwable $e) {
            $instance->status = 'failed';
            $instance->save();
            $op?->update([
                'status' => 'failed',
                'error_summary' => $e->getMessage(),
                'completed_at' => now()->toImmutable(),
            ]);
            throw $e;
        }

        $instance->setRelation('server', $server);

        return [
            'instance' => $instance,
            'credential' => $credential,
            'connection' => $this->buildConnectionInfo($instance, $credential),
        ];
    }

    /** @return array{credential: DatabaseCredential, connection: array<string, mixed>} */
    public function rotatePassword(DatabaseInstance $instance, string $actorUserId): array
    {
        $server = $instance->server()->firstOrFail();
        $newPassword = Str::password(32, true, true, false, false);
        $quota = $this->quotaResolver->resolveForTenant($instance->tenant_id);

        $op = DatabaseOperation::query()->create([
            'tenant_id' => $instance->tenant_id,
            'server_id' => $server->id,
            'database_instance_id' => $instance->id,
            'actor_user_id' => $actorUserId,
            'operation' => 'rotate_password',
            'status' => 'pending',
            'started_at' => now()->toImmutable(),
        ]);

        try {
            $this->driver->rotateRolePassword($server, $instance->owner_role, $newPassword);

            $credential = DB::transaction(function () use ($instance, $newPassword, $quota): DatabaseCredential {
                DatabaseCredential::query()
                    ->where('database_instance_id', $instance->id)
                    ->where('role_type', 'owner')
                    ->whereNull('revoked_at')
                    ->update(['revoked_at' => now()->toImmutable()]);

                return DatabaseCredential::query()->create([
                    'database_instance_id' => $instance->id,
                    'username' => $instance->owner_role,
                    'password_encrypted' => $newPassword,
                    'role_type' => 'owner',
                    'connection_limit' => max(1, $quota['max_connections_per_db']),
                    'rotated_at' => now()->toImmutable(),
                ]);
            });

            $op->update([
                'status' => 'completed',
                'completed_at' => now()->toImmutable(),
            ]);

            $this->recordAudit($actorUserId, 'gdh.database.password_rotated', 'database_instance', $instance->id, [
                'tenant_id' => $instance->tenant_id,
                'db_name' => $instance->db_name,
            ]);
        } catch (Throwable $e) {
            $op->update([
                'status' => 'failed',
                'error_summary' => $e->getMessage(),
                'completed_at' => now()->toImmutable(),
            ]);
            throw $e;
        }

        $instance->setRelation('server', $server);

        return [
            'credential' => $credential,
            'connection' => $this->buildConnectionInfo($instance, $credential),
        ];
    }

    public function suspendInstance(DatabaseInstance $instance, string $actorUserId, ?string $reason = null): DatabaseInstance
    {
        $server = $instance->server()->firstOrFail();
        $this->driver->suspendRole($server, $instance->owner_role);

        $instance->status = 'suspended';
        $instance->enforcement_state = 'suspended';
        $instance->suspended_at = now()->toImmutable();
        $instance->save();

        DatabaseOperation::query()->create([
            'tenant_id' => $instance->tenant_id,
            'server_id' => $server->id,
            'database_instance_id' => $instance->id,
            'actor_user_id' => $actorUserId,
            'operation' => 'suspend',
            'status' => 'completed',
            'metadata' => ['reason' => $reason],
            'started_at' => now()->toImmutable(),
            'completed_at' => now()->toImmutable(),
        ]);

        $this->recordAudit($actorUserId, 'gdh.database.suspended', 'database_instance', $instance->id, [
            'tenant_id' => $instance->tenant_id,
            'reason' => $reason,
        ]);

        return $instance;
    }

    public function restoreInstance(DatabaseInstance $instance, string $actorUserId): DatabaseInstance
    {
        $server = $instance->server()->firstOrFail();
        $quota = $this->quotaResolver->resolveForTenant($instance->tenant_id);

        $this->driver->restoreRole($server, $instance->owner_role, max(1, $quota['max_connections_per_db']));
        $this->driver->setDatabaseReadOnly($server, $instance->db_name, false);

        $instance->status = 'active';
        $instance->enforcement_state = 'normal';
        $instance->suspended_at = null;
        $instance->grace_until = null;
        $instance->save();

        DatabaseOperation::query()->create([
            'tenant_id' => $instance->tenant_id,
            'server_id' => $server->id,
            'database_instance_id' => $instance->id,
            'actor_user_id' => $actorUserId,
            'operation' => 'restore',
            'status' => 'completed',
            'started_at' => now()->toImmutable(),
            'completed_at' => now()->toImmutable(),
        ]);

        $this->recordAudit($actorUserId, 'gdh.database.restored', 'database_instance', $instance->id, [
            'tenant_id' => $instance->tenant_id,
        ]);

        return $instance;
    }

    public function deleteInstance(DatabaseInstance $instance, string $actorUserId): DatabaseInstance
    {
        $server = $instance->server()->firstOrFail();
        $instance->status = 'deleting';
        $instance->save();

        $this->driver->dropDatabaseAndRole($server, $instance->db_name, $instance->owner_role);

        DatabaseCredential::query()
            ->where('database_instance_id', $instance->id)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()->toImmutable()]);

        $instance->status = 'deleted';
        $instance->deleted_at = now()->toImmutable();
        $instance->save();

        DatabaseOperation::query()->create([
            'tenant_id' => $instance->tenant_id,
            'server_id' => $server->id,
            'database_instance_id' => $instance->id,
            'actor_user_id' => $actorUserId,
            'operation' => 'delete',
            'status' => 'completed',
            'started_at' => now()->toImmutable(),
            'completed_at' => now()->toImmutable(),
        ]);

        $this->recordAudit($actorUserId, 'gdh.database.deleted', 'database_instance', $instance->id, [
            'tenant_id' => $instance->tenant_id,
            'db_name' => $instance->db_name,
        ]);

        return $instance;
    }

    /** @param array<string, mixed> $data */
    public function overrideTenantQuota(string $tenantId, array $data, string $actorUserId): DatabaseQuota
    {
        $quota = DatabaseQuota::query()->updateOrCreate(
            ['tenant_id' => $tenantId],
            [
                'plan_code' => isset($data['plan_code']) ? (string) $data['plan_code'] : null,
                'max_databases' => (int) $data['max_databases'],
                'max_storage_bytes' => (int) $data['max_storage_bytes'],
                'max_connections_per_db' => (int) ($data['max_connections_per_db'] ?? 10),
                'allow_external_access' => (bool) ($data['allow_external_access'] ?? true),
                'override_notes' => isset($data['override_notes']) ? (string) $data['override_notes'] : null,
                'updated_by_user_id' => $actorUserId,
            ],
        );

        DatabaseOperation::query()->create([
            'tenant_id' => $tenantId,
            'actor_user_id' => $actorUserId,
            'operation' => 'upgrade_quota',
            'status' => 'completed',
            'metadata' => [
                'max_databases' => $quota->max_databases,
                'max_storage_bytes' => $quota->max_storage_bytes,
            ],
            'started_at' => now()->toImmutable(),
            'completed_at' => now()->toImmutable(),
        ]);

        $this->recordAudit($actorUserId, 'gdh.quota.overridden', 'tenant', $tenantId, [
            'max_databases' => $quota->max_databases,
            'max_storage_bytes' => $quota->max_storage_bytes,
        ]);

        return $quota;
    }

    /** @return array<string, mixed> */
    public function buildConnectionInfo(DatabaseInstance $instance, DatabaseCredential $credential): array
    {
        $server = $instance->relationLoaded('server') ? $instance->server : $instance->server()->firstOrFail();
        $publicHost = $server->public_host ?: $server->private_host;
        $password = (string) $credential->password_encrypted;
        $user = $credential->username;
        $db = $instance->db_name;
        $encPass = rawurlencode($password);

        return [
            'host' => $publicHost,
            'private_host' => $server->private_host,
            'database' => $db,
            'username' => $user,
            'password' => $password,
            'port_transaction' => $server->pgbouncer_tx_port,
            'port_session' => $server->pgbouncer_session_port,
            'sslmode' => 'require',
            'connection_string_transaction' => "postgresql://{$user}:{$encPass}@{$publicHost}:{$server->pgbouncer_tx_port}/{$db}?sslmode=require",
            'connection_string_session' => "postgresql://{$user}:{$encPass}@{$publicHost}:{$server->pgbouncer_session_port}/{$db}?sslmode=require",
        ];
    }

    /** @param array<string, mixed> $metadata */
    private function recordAudit(string $actorUserId, string $action, string $targetType, string $targetId, array $metadata): void
    {
        PlatformAuditEvent::query()->create([
            'id' => (string) Str::uuid(),
            'actor_user_id' => $actorUserId,
            'action' => $action,
            'target_type' => $targetType,
            'target_id' => $targetId,
            'metadata' => $metadata,
            'created_at' => now()->utc()->format('Y-m-d H:i:s.u'),
        ]);
    }
}
