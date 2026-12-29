<?php
// pragma: allowlist secret

namespace Tests\Feature\DatabaseHosting;

use App\Models\DatabaseHosting\DatabaseCredential;
use App\Models\DatabaseHosting\DatabaseInstance;
use App\Models\DatabaseHosting\DatabaseServer;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\DatabaseHosting\FakeClusterDriver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi;
use Tests\TestCase;

class DatabaseHostingTest extends TestCase
{
    use InteractsWithPlatformAdminApi;
    use RefreshDatabase;

    private FakeClusterDriver $driver;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true);
        config()->set('database-hosting.enabled', true);
        config()->set('database-hosting.driver', 'fake');
        config()->set('database-hosting.grace_hours', 48);

        $this->driver = app(FakeClusterDriver::class);
        $this->driver->reset();
    }

    /** @return array{0: User, 1: Tenant, 2: string} */
    private function createCustomer(string $planCode = 'grow'): array
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
            'account_status' => 'active',
        ]);
        $tenant = Tenant::query()->create([
            'name' => 'GDH Biz '.Str::random(5),
            'slug' => 'gdh-'.strtolower(Str::random(6)),
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_code' => $planCode,
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        return [$user, $tenant, $user->createToken('test')->plainTextToken];
    }

    private function createActiveServer(): DatabaseServer
    {
        return DatabaseServer::query()->create([
            'code' => 'gdh-pg-01',
            'name' => 'GDH Primary SG',
            'region' => 'ap-southeast-sgp',
            'engine' => 'postgresql',
            'engine_version' => '18',
            'private_host' => '10.88.0.10',
            'public_host' => 'db.gosme.my',
            'pg_port' => 5432,
            'pgbouncer_tx_port' => 6432,
            'pgbouncer_session_port' => 6433,
            'provisioner_user' => 'gdh_provisioner',
            'provisioner_password_encrypted' => 'secret-prov-pass',
            'max_databases' => 250,
            'max_storage_bytes' => 80 * 1024 * 1024 * 1024,
            'status' => 'active',
        ]);
    }

    private function asToken(string $token): self
    {
        $this->app['auth']->forgetGuards();

        return $this->withToken($token);
    }

    public function test_super_admin_can_register_server_and_non_super_admin_is_forbidden(): void
    {
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $this->asToken($supportToken)
            ->postJson('/api/platform/admin/databases/servers', [
                'code' => 'gdh-pg-01',
                'name' => 'GDH SG',
                'private_host' => '10.88.0.10',
            ])
            ->assertStatus(403);

        [, $adminToken] = $this->createPlatformStaffUser('SUPER_ADMIN');
        $res = $this->asToken($adminToken)
            ->postJson('/api/platform/admin/databases/servers', [
                'code' => 'gdh-pg-01',
                'name' => 'GDH Primary SG',
                'private_host' => '10.88.0.10',
                'public_host' => 'db.gosme.my',
                'provisioner_password' => 'super-secret-value',
            ])
            ->assertStatus(201);

        $serverId = (string) $res->json('data.id');
        $this->assertArrayNotHasKey('provisioner_password_encrypted', $res->json('data'));

        $raw = DB::table('database_servers')->where('id', $serverId)->value('provisioner_password_encrypted');
        $this->assertNotSame('super-secret-value', $raw);

        $this->asToken($adminToken)
            ->postJson("/api/platform/admin/databases/servers/{$serverId}/health-check")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');
    }

    public function test_starter_plan_is_blocked_from_creating_databases(): void
    {
        $this->createActiveServer();
        [, , $token] = $this->createCustomer('starter');

        $this->asToken($token)
            ->postJson('/api/databases', ['display_name' => 'Starter Blocked DB'])
            ->assertStatus(403);
    }

    public function test_grow_tenant_provisions_isolated_encrypted_database_with_idempotency(): void
    {
        $this->createActiveServer();
        [, , $tokenA] = $this->createCustomer('grow');
        [, , $tokenB] = $this->createCustomer('grow');

        $res1 = $this->asToken($tokenA)
            ->postJson('/api/databases', [
                'display_name' => 'Kedai Online DB',
                'idempotency_key' => 'req-key-001',
            ])
            ->assertStatus(201);

        $instanceId = (string) $res1->json('data.id');
        $dbName = (string) $res1->json('data.db_name');
        $password = (string) $res1->json('data.connection.password');

        $this->assertStringStartsWith('gdh_db_', $dbName);
        $this->assertArrayHasKey($dbName, $this->driver->databases);
        $this->assertStringContainsString(':6432/', (string) $res1->json('data.connection.connection_string_transaction'));
        $this->assertStringContainsString(':6433/', (string) $res1->json('data.connection.connection_string_session'));
        $this->assertStringContainsString('sslmode=require', (string) $res1->json('data.connection.connection_string_transaction'));

        $rawCred = DB::table('database_credentials')->where('database_instance_id', $instanceId)->value('password_encrypted');
        $this->assertNotSame($password, $rawCred);

        $res2 = $this->asToken($tokenA)
            ->postJson('/api/databases', [
                'display_name' => 'Kedai Online DB',
                'idempotency_key' => 'req-key-001',
            ])
            ->assertStatus(201);
        $this->assertSame($instanceId, (string) $res2->json('data.id'));

        $this->asToken($tokenB)
            ->getJson("/api/databases/{$instanceId}")
            ->assertStatus(404);
        $this->asToken($tokenB)
            ->postJson("/api/databases/{$instanceId}/credentials/rotate")
            ->assertStatus(404);
        $this->asToken($tokenB)
            ->deleteJson("/api/databases/{$instanceId}")
            ->assertStatus(404);
    }

    public function test_quota_enforcement_read_only_and_recovery_after_upgrade(): void
    {
        $this->createActiveServer();
        [, $tenant, $token] = $this->createCustomer('grow');
        [, $adminToken] = $this->createPlatformStaffUser('SUPER_ADMIN');

        $res = $this->asToken($token)
            ->postJson('/api/databases', ['display_name' => 'Quota Test DB'])
            ->assertStatus(201);
        $instanceId = (string) $res->json('data.id');
        $dbName = (string) $res->json('data.db_name');

        $twoGb = 2 * 1024 * 1024 * 1024;
        $this->driver->setMeasuredSize($dbName, (int) ($twoGb * 0.85), 3);
        Artisan::call('gdh:collect-usage');
        $this->assertSame('warning', DatabaseInstance::query()->findOrFail($instanceId)->enforcement_state);

        $this->driver->setMeasuredSize($dbName, $twoGb + 1024, 2);
        Artisan::call('gdh:collect-usage');
        $instance = DatabaseInstance::query()->findOrFail($instanceId);
        $this->assertSame('grace', $instance->enforcement_state);
        $this->assertNotNull($instance->grace_until);

        $instance->grace_until = now()->subMinute();
        $instance->save();

        Artisan::call('gdh:collect-usage');
        $instance->refresh();
        $this->assertSame('read_only', $instance->status);
        $this->assertTrue($this->driver->databases[$dbName]['read_only']);

        $this->asToken($adminToken)
            ->putJson("/api/platform/admin/databases/quotas/{$tenant->id}", [
                'max_databases' => 10,
                'max_storage_bytes' => 10 * 1024 * 1024 * 1024,
                'max_connections_per_db' => 20,
                'allow_external_access' => true,
                'override_notes' => 'Upgraded for testing',
            ])
            ->assertOk();

        Artisan::call('gdh:collect-usage');
        $instance->refresh();
        $this->assertSame('active', $instance->status);
        $this->assertFalse($this->driver->databases[$dbName]['read_only']);
    }

    public function test_rotation_suspend_restore_and_delete_lifecycle(): void
    {
        $this->createActiveServer();
        [, , $token] = $this->createCustomer('grow');
        [, $adminToken] = $this->createPlatformStaffUser('SUPER_ADMIN');

        $res = $this->asToken($token)
            ->postJson('/api/databases', ['display_name' => 'Lifecycle DB'])
            ->assertStatus(201);
        $instanceId = (string) $res->json('data.id');
        $dbName = (string) $res->json('data.db_name');
        $oldPass = (string) $res->json('data.connection.password');

        $rot = $this->asToken($token)
            ->postJson("/api/databases/{$instanceId}/credentials/rotate")
            ->assertOk();
        $newPass = (string) $rot->json('data.connection.password');
        $this->assertNotSame($oldPass, $newPass);
        $this->assertSame(1, DatabaseCredential::query()->where('database_instance_id', $instanceId)->whereNull('revoked_at')->count());

        $this->asToken($adminToken)
            ->postJson("/api/platform/admin/databases/instances/{$instanceId}/suspend", ['reason' => 'Abuse check'])
            ->assertOk()
            ->assertJsonPath('data.status', 'suspended');
        $this->assertTrue($this->driver->databases[$dbName]['suspended']);

        $this->asToken($adminToken)
            ->postJson("/api/platform/admin/databases/instances/{$instanceId}/restore")
            ->assertOk()
            ->assertJsonPath('data.status', 'active');
        $this->assertFalse($this->driver->databases[$dbName]['suspended']);

        $this->asToken($token)
            ->deleteJson("/api/databases/{$instanceId}")
            ->assertOk()
            ->assertJsonPath('data.status', 'deleted');
        $this->assertArrayNotHasKey($dbName, $this->driver->databases);
    }
}
