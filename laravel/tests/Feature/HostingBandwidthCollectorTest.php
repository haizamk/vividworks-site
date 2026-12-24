<?php

namespace Tests\Feature;

use App\Models\HostingBandwidthSyncRun;
use App\Models\HostingBandwidthUnmappedDaily;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantBandwidthDaily;
use App\Models\TenantHostingUsage;
use App\Models\TenantHostingUsageMonthly;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Hosting\Bandwidth\CloudflareBandwidthCollectorService;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class HostingBandwidthCollectorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Config::set('hosting-usage.parent_host', 'gosme.my');
        Config::set('hosting-usage.staging_slug_prefix', 'demo-');
        Config::set('hosting-usage.cloudflare.api_token', 'test-cf-token');
        Config::set('hosting-usage.cloudflare.zone_id', 'zone-gosme-test');
        Config::set('hosting-usage.cloudflare.max_retries', 0);
        Config::set('hosting-usage.cloudflare.query_limit', 1000);
    }

    public function test_mapping_filters_reserved_demo_foreign_and_quarantines_unmapped_hosts(): void
    {
        [$userA, $tenantA] = $this->createTenantWithPublication('starter', 'kafe-a', 'gosme.my');
        [, $tenantB] = $this->createTenantWithPublication('grow', 'klinik-b', 'gosme.my');
        // Publication under a foreign parent_host must NOT match gosme.my slug lookup
        $this->createTenantWithPublication('starter', 'kafe-foreign', 'other.my');

        $this->fakeGraphql([
            $this->gqlRow('kafe-a.gosme.my', 'hit', 1000, 2),
            $this->gqlRow('klinik-b.gosme.my', 'none', 2500, 4),
            $this->gqlRow('demo-spae2e-demo.gosme.my', 'none', 9999, 10),
            $this->gqlRow('app.gosme.my', 'none', 8888, 8),
            $this->gqlRow('www.gosme.my', 'none', 7777, 7),
            $this->gqlRow('m.gosme.my', 'none', 6666, 6),
            $this->gqlRow('gosme.my', 'none', 5555, 5),
            $this->gqlRow('unknown-bot.gosme.my', 'none', 4444, 4),
            $this->gqlRow('kafe-foreign.gosme.my', 'none', 3333, 3),
        ]);

        $collector = app(CloudflareBandwidthCollectorService::class);
        $run = $collector->syncDate(CarbonImmutable::create(2026, 12, 24, 12, 0, 0, 'Asia/Kuala_Lumpur'));

        $this->assertSame('SUCCESS', $run->status);
        $this->assertSame(2, $run->tenant_count);
        $this->assertSame(2, $run->records_inserted);
        $this->assertSame(7, $run->unmapped_records);

        $this->assertSame(1000, (int) TenantHostingUsage::query()->findOrFail($tenantA->id)->bandwidth_used_bytes);
        $this->assertSame(2500, (int) TenantHostingUsage::query()->findOrFail($tenantB->id)->bandwidth_used_bytes);
        $this->assertSame(7, HostingBandwidthUnmappedDaily::query()->count());
        $this->assertDatabaseHas('hosting_bandwidth_unmapped_daily', [
            'hostname' => 'demo-spae2e-demo.gosme.my',
            'reason' => 'staging_prefix_excluded',
        ]);
        $this->assertDatabaseHas('hosting_bandwidth_unmapped_daily', [
            'hostname' => 'unknown-bot.gosme.my',
            'reason' => 'no_active_publication',
        ]);

        // Ensure API returns unavailable when bandwidth_enabled=false / source=none (strict scope control)
        Config::set('hosting-usage.bandwidth_enabled', false);
        Config::set('hosting-usage.bandwidth_source', 'none');
        Sanctum::actingAs($userA);
        $this->getJson('/api/tenant/hosting-usage')
            ->assertOk()
            ->assertJsonPath('bandwidth.available', false)
            ->assertJsonPath('bandwidth.used_bytes', null);

        // When explicitly enabled with source=cloudflare_graphql, returns real tenant A value only
        Config::set('hosting-usage.bandwidth_enabled', true);
        Config::set('hosting-usage.bandwidth_source', 'cloudflare_graphql');
        $this->getJson("/api/tenant/hosting-usage?tenant_id={$tenantB->id}", ['X-Tenant-Id' => $tenantB->id])
            ->assertOk()
            ->assertJsonPath('bandwidth.available', true)
            ->assertJsonPath('bandwidth.used_bytes', 1000)
            ->assertJsonPath('disk.upload_blocked', false);
    }

    public function test_cache_accounting_counts_edge_response_bytes_once_and_logs_unknown_status(): void
    {
        [, $tenant] = $this->createTenantWithPublication('starter', 'kedai-cache', 'gosme.my');

        $this->fakeGraphql([
            $this->gqlRow('kedai-cache.gosme.my', 'hit', 100, 1),
            $this->gqlRow('kedai-cache.gosme.my', 'revalidated', 200, 1),
            $this->gqlRow('kedai-cache.gosme.my', 'miss', 300, 1),
            $this->gqlRow('kedai-cache.gosme.my', 'none', 400, 1),
            $this->gqlRow('kedai-cache.gosme.my', 'dynamic', 500, 1),
            $this->gqlRow('kedai-cache.gosme.my', 'mystery_edge_state', 600, 1),
        ]);

        $run = app(CloudflareBandwidthCollectorService::class)
            ->syncDate(CarbonImmutable::create(2026, 12, 24, 9, 0, 0, 'Asia/Kuala_Lumpur'));

        $this->assertSame('SUCCESS', $run->status);
        $this->assertSame(['mystery_edge_state'], $run->unknown_cache_statuses);

        $daily = TenantBandwidthDaily::query()->where('tenant_id', $tenant->id)->firstOrFail();
        $this->assertSame(2100, (int) $daily->bytes_sent); // 100+200+300+400+500+600 counted ONCE
        $this->assertSame(300, (int) $daily->cache_hit_bytes); // hit+revalidated
        $this->assertSame(1200, (int) $daily->cache_miss_bytes); // miss+none+dynamic
        $this->assertSame(600, (int) $daily->unknown_cache_bytes);
        $this->assertSame(6, (int) $daily->request_count);
    }

    public function test_idempotent_upsert_overwrite_and_multi_hostname_monthly_aggregation(): void
    {
        [, $tenant] = $this->createTenantWithPublication('grow', 'brand-satu', 'gosme.my');
        // Second hostname owned by the same tenant
        $this->addPublicationForTenant($tenant, 'brand-dua', 'gosme.my');

        $collector = app(CloudflareBandwidthCollectorService::class);
        $dec23 = CarbonImmutable::create(2026, 12, 23, 12, 0, 0, 'Asia/Kuala_Lumpur');
        $dec24 = CarbonImmutable::create(2026, 12, 24, 12, 0, 0, 'Asia/Kuala_Lumpur');

        // Sync Dec 23
        $this->fakeGraphql([
            $this->gqlRow('brand-satu.gosme.my', 'none', 1000, 1),
            $this->gqlRow('brand-dua.gosme.my', 'hit', 2000, 2),
        ]);
        $collector->syncDate($dec23);

        // Repeat Dec 23 sync with IDENTICAL payload -> MUST NOT double count
        $collector->syncDate($dec23);
        $this->assertSame(3000, (int) TenantHostingUsage::query()->findOrFail($tenant->id)->bandwidth_used_bytes);

        // Updated source payload on Dec 23 -> OVERWRITES (not +=)
        $this->fakeGraphql([
            $this->gqlRow('brand-satu.gosme.my', 'none', 1500, 2),
            $this->gqlRow('brand-dua.gosme.my', 'hit', 2000, 2),
        ]);
        $collector->syncDate($dec23);
        $this->assertSame(3500, (int) TenantHostingUsage::query()->findOrFail($tenant->id)->bandwidth_used_bytes);

        // Sync Dec 24 adds to monthly sum (3500 + 500 = 4000)
        $this->fakeGraphql([
            $this->gqlRow('brand-satu.gosme.my', 'none', 500, 1),
        ]);
        $collector->syncDate($dec24);
        $this->assertSame(4000, (int) TenantHostingUsage::query()->findOrFail($tenant->id)->bandwidth_used_bytes);
    }

    public function test_od_02_04_final_sync_failure_blocks_rollover_and_retry_succeeds_idempotently(): void
    {
        [, $tenant] = $this->createTenantWithPublication('pro', 'warisan-pro', 'gosme.my');
        $diskBytes = 123456789;
        TenantHostingUsage::query()->create([
            'tenant_id' => $tenant->id,
            'disk_used_bytes' => $diskBytes,
            'disk_releases_bytes' => $diskBytes,
            'disk_media_bytes' => 0,
            'disk_reconciled_at' => now(),
            'bandwidth_used_bytes' => 5000,
        ]);

        // Seed existing Dec 31 record before API failure
        $collector = app(CloudflareBandwidthCollectorService::class);
        $this->fakeGraphql([$this->gqlRow('warisan-pro.gosme.my', 'none', 5000, 5)]);
        $collector->syncDate(CarbonImmutable::create(2026, 12, 31, 12, 0, 0, 'Asia/Kuala_Lumpur'));

        $jan1At0015Myt = CarbonImmutable::create(2027, 1, 1, 0, 15, 0, 'Asia/Kuala_Lumpur');

        // 1) Simulate Cloudflare API HTTP 500 during final sync -> MUST keep 5000 & MUST NOT close 2026-12!
        Http::swap(new \Illuminate\Http\Client\Factory());
        Http::fake(['api.cloudflare.com/*' => Http::response(['error' => 'upstream down'], 500)]);

        $failedOutcome = $collector->runMonthEndFinalSyncAndRollover($jan1At0015Myt);
        $this->assertSame('FAILED', $failedOutcome['status']);
        $this->assertNull($failedOutcome['rollover']);
        $this->assertSame(0, TenantHostingUsageMonthly::query()->where('tenant_id', $tenant->id)->count());
        $this->assertSame(5000, (int) TenantHostingUsage::query()->findOrFail($tenant->id)->bandwidth_used_bytes);

        // 2) Retry final sync with final complete payload (7000 bytes on Dec 31) -> closes 2026-12 & resets BW to 0 while Disk stays intact
        $this->fakeGraphql([$this->gqlRow('warisan-pro.gosme.my', 'none', 7000, 7)]);
        $okOutcome = $collector->runMonthEndFinalSyncAndRollover($jan1At0015Myt);
        $this->assertSame('SUCCESS', $okOutcome['status']);
        $this->assertSame(1, $okOutcome['rollover']['processed']);

        $monthly = TenantHostingUsageMonthly::query()
            ->where('tenant_id', $tenant->id)
            ->where('period_key', '2026-12')
            ->firstOrFail();
        $this->assertSame(7000, (int) $monthly->bandwidth_used_bytes);
        $this->assertSame($diskBytes, (int) $monthly->disk_used_bytes);

        $usage = TenantHostingUsage::query()->findOrFail($tenant->id);
        $this->assertSame(0, (int) $usage->bandwidth_used_bytes);
        $this->assertSame($diskBytes, (int) $usage->disk_used_bytes);
        $this->assertSame('2026-12', $usage->last_bandwidth_rollover_period);

        // 3) Late-arriving data for CLOSED month 2026-12 MUST be skipped (never silently mutate closed period)
        $this->fakeGraphql([$this->gqlRow('warisan-pro.gosme.my', 'none', 999999, 99)]);
        $lateRun = $collector->syncDate(CarbonImmutable::create(2026, 12, 31, 12, 0, 0, 'Asia/Kuala_Lumpur'));
        $this->assertSame('SKIPPED', $lateRun->status);
        $this->assertSame(1, $lateRun->records_skipped);
        $this->assertSame(7000, (int) TenantHostingUsageMonthly::query()->findOrFail($monthly->id)->bandwidth_used_bytes);
        $this->assertSame(7000, (int) TenantBandwidthDaily::query()->where('tenant_id', $tenant->id)->where('usage_date', '2026-12-31')->value('bytes_sent'));
    }

    public function test_scope_controls_default_to_disabled(): void
    {
        $this->assertSame('none', env('HOSTING_USAGE_BANDWIDTH_SOURCE', 'none'));
        $this->assertFalse((bool) env('HOSTING_USAGE_SCHEDULER_ENABLED', false));
        $this->assertFalse((bool) env('HOSTING_USAGE_ENFORCEMENT_ENABLED', false));
        $this->assertFalse((bool) env('HOSTING_USAGE_BANDWIDTH_ENABLED', false));
        $this->assertSame(0, HostingBandwidthSyncRun::query()->count());
    }

    /**
     * @param  list<array<string, mixed>>  $groups
     */
    private function fakeGraphql(array $groups): void
    {
        Http::swap(new \Illuminate\Http\Client\Factory());
        Http::fake([
            'api.cloudflare.com/*' => Http::response([
                'data' => [
                    'viewer' => [
                        'zones' => [[
                            'httpRequestsAdaptiveGroups' => $groups,
                        ]],
                    ],
                ],
                'errors' => null,
            ], 200),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function gqlRow(string $host, string $cacheStatus, int $bytes, int $count): array
    {
        return [
            'sum' => ['edgeResponseBytes' => $bytes],
            'count' => $count,
            'dimensions' => [
                'clientRequestHttpHost' => $host,
                'cacheStatus' => $cacheStatus,
            ],
        ];
    }

    /**
     * @return array{0: User, 1: Tenant}
     */
    private function createTenantWithPublication(string $planCode, string $slug, string $parentHost): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $tenant = Tenant::query()->create([
            'slug' => 't-'.Str::lower(Str::random(8)),
            'name' => 'Tenant BW',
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

        $this->addPublicationForTenant($tenant, $slug, $parentHost, $user);

        return [$user, $tenant];
    }

    private function addPublicationForTenant(Tenant $tenant, string $slug, string $parentHost, ?User $user = null): void
    {
        $ownerId = $user?->id ?? User::factory()->create(['email_verified_at' => now()])->id;
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_'.Str::lower(Str::random(6)),
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('a', 64),
            'manifest' => ['pages' => ['index.html']],
            'storage_prefix' => 'releases/'.Str::uuid(),
            'created_by_user_id' => $ownerId,
        ]);

        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $release->project_id,
            'slug' => $slug,
            'parent_host' => $parentHost,
            'active_release_id' => $release->id,
            'created_by_user_id' => $ownerId,
        ]);
    }
}
