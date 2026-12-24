<?php

namespace Tests\Feature;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantHostingUsage;
use App\Models\TenantHostingUsageMonthly;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Hosting\TenantBandwidthRolloverService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HostingUsageApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_returns_unavailable_honestly_when_tenant_has_no_measured_usage(): void
    {
        [$user, $tenant] = $this->createAuthenticatedTenant('starter');
        Sanctum::actingAs($user);

        $this->getJson('/api/tenant/hosting-usage')
            ->assertOk()
            ->assertJsonPath('status', 'unavailable')
            ->assertJsonPath('plan_code', 'starter')
            ->assertJsonPath('disk.available', false)
            ->assertJsonPath('disk.used_bytes', null)
            ->assertJsonPath('disk.upload_blocked', false)
            ->assertJsonPath('bandwidth.available', false)
            ->assertJsonPath('bandwidth.used_bytes', null)
            ->assertJsonPath('history', []);

        $this->assertNotEmpty($tenant->id);
    }

    public function test_returns_disk_usage_with_observe_only_enforcement_by_default(): void
    {
        Config::set('hosting-usage.enforcement_enabled', false);
        [$user, $tenant] = $this->createAuthenticatedTenant('starter');

        $fullBytes = 500 * 1024 * 1024;
        TenantHostingUsage::query()->create([
            'tenant_id' => $tenant->id,
            'disk_used_bytes' => $fullBytes,
            'disk_releases_bytes' => $fullBytes,
            'disk_media_bytes' => 0,
            'disk_reconciled_at' => now(),
            'bandwidth_used_bytes' => 0,
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/tenant/hosting-usage')
            ->assertOk()
            ->assertJsonPath('status', 'available')
            ->assertJsonPath('disk.available', true)
            ->assertJsonPath('disk.used_bytes', $fullBytes)
            ->assertJsonPath('disk.upload_blocked', false);
    }

    public function test_od_01_monthly_rollover_is_idempotent_and_never_resets_disk(): void
    {
        [, $tenant] = $this->createAuthenticatedTenant('grow');
        $diskBytes = 245 * 1024 * 1024;
        $bwBytes = 12 * 1024 * 1024 * 1024;

        TenantHostingUsage::query()->create([
            'tenant_id' => $tenant->id,
            'disk_used_bytes' => $diskBytes,
            'disk_releases_bytes' => $diskBytes,
            'disk_media_bytes' => 0,
            'disk_reconciled_at' => now(),
            'bandwidth_used_bytes' => $bwBytes,
            'last_bandwidth_rollover_period' => null,
        ]);

        $janFirstMyt = CarbonImmutable::create(2027, 1, 1, 0, 0, 0, 'Asia/Kuala_Lumpur');
        $service = app(TenantBandwidthRolloverService::class);

        // First run archives 2026-12 and resets bandwidth to 0 while keeping disk unchanged.
        $this->assertTrue($service->rolloverTenant($tenant->id, $janFirstMyt));

        $usage = TenantHostingUsage::query()->findOrFail($tenant->id);
        $this->assertSame(0, (int) $usage->bandwidth_used_bytes);
        $this->assertSame($diskBytes, (int) $usage->disk_used_bytes);
        $this->assertSame('2026-12', $usage->last_bandwidth_rollover_period);

        // Simulate new cycle bandwidth accrued before accidental duplicate scheduler run.
        $usage->forceFill(['bandwidth_used_bytes' => 1024])->save();

        // Second run MUST skip (idempotent) — no duplicate archive and no reset of accrued bytes.
        $this->assertFalse($service->rolloverTenant($tenant->id, $janFirstMyt));

        $usage->refresh();
        $this->assertSame(1024, (int) $usage->bandwidth_used_bytes);
        $this->assertSame(
            1,
            TenantHostingUsageMonthly::query()
                ->where('tenant_id', $tenant->id)
                ->where('period_key', '2026-12')
                ->count(),
        );
    }

    public function test_isolates_hosting_usage_strictly_per_tenant(): void
    {
        [$userA, $tenantA] = $this->createAuthenticatedTenant('starter');
        [, $tenantB] = $this->createAuthenticatedTenant('grow');

        TenantHostingUsage::query()->create([
            'tenant_id' => $tenantB->id,
            'disk_used_bytes' => 999999,
            'disk_releases_bytes' => 999999,
            'disk_media_bytes' => 0,
            'disk_reconciled_at' => now(),
            'bandwidth_used_bytes' => 555555,
        ]);

        Sanctum::actingAs($userA);

        $this->getJson('/api/tenant/hosting-usage')
            ->assertOk()
            ->assertJsonPath('status', 'unavailable')
            ->assertJsonPath('disk.used_bytes', null);

        $this->assertNotSame($tenantA->id, $tenantB->id);
    }

    /**
     * @return array{0: User, 1: Tenant}
     */
    private function createAuthenticatedTenant(string $planCode): array
    {
        $user = User::factory()->create([
            'email_verified_at' => now(),
        ]);
        $tenant = Tenant::query()->create([
            'slug' => 'tenant-'.Str::lower(Str::random(8)),
            'name' => 'Tenant QA',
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

        return [$user, $tenant];
    }
}
