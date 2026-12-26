<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Generation;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminOverviewAndSearchTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_overview_returns_real_customer_business_account_and_website_metrics_only(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $activeCustomer = User::factory()->create([
            'name' => 'Aisyah Bakery',
            'email' => 'aisyah@contoh.my',
            'account_status' => 'active',
            'email_verified_at' => now(),
            'created_at' => now()->subDays(2),
        ]);
        $suspendedCustomer = User::factory()->create([
            'name' => 'Budi Trading',
            'email' => 'budi@contoh.my',
            'account_status' => 'suspended',
            'email_verified_at' => null,
            'created_at' => now()->subDays(12),
        ]);

        $tenantActive = Tenant::query()->create([
            'name' => 'Aisyah Digital Sdn Bhd',
            'slug' => 'aisyah-digital',
            'status' => 'active',
        ]);
        $tenantSuspended = Tenant::query()->create([
            'name' => 'Budi Ventures',
            'slug' => 'budi-ventures',
            'status' => 'suspended',
        ]);

        TenantMembership::query()->create([
            'tenant_id' => $tenantActive->id,
            'user_id' => $activeCustomer->id,
            'role' => 'owner',
            'joined_at' => now()->subDays(2),
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenantSuspended->id,
            'user_id' => $suspendedCustomer->id,
            'role' => 'owner',
            'joined_at' => now()->subDays(12),
        ]);

        $publishedProject = Project::query()->create([
            'tenant_id' => $tenantActive->id,
            'project_id' => 'proj_pub_001',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Kedai Kek Aisyah',
        ]);
        $publishedProject->forceFill(['created_at' => now()->subDays(2)])->save();
        $draftProject = Project::query()->create([
            'tenant_id' => $tenantActive->id,
            'project_id' => 'proj_drf_002',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Katering Aisyah',
        ]);
        $draftProject->forceFill(['created_at' => now()->subDays(10)])->save();

        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $publishedProject->project_id,
            'request_id' => (string) Str::uuid(),
            'status' => 'succeeded',
        ]);
        $generation->forceFill(['created_at' => now()->subDays(2)])->save();
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantActive->id,
            'project_id' => $publishedProject->project_id,
            'generation_id' => $generation->id,
            'output_sha256' => str_repeat('a', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/test',
            'total_bytes' => 1024,
            'created_by_user_id' => $activeCustomer->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantActive->id,
            'project_id' => $publishedProject->project_id,
            'slug' => 'kek-aisyah',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $activeCustomer->id,
        ]);

        $failedGen = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $draftProject->project_id,
            'request_id' => (string) Str::uuid(),
            'status' => 'failed',
        ]);
        $failedGen->forceFill(['created_at' => now()->subDay()])->save();

        $res7 = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/overview?days=7') // pragma: allowlist secret
            ->assertOk();

        $res7->assertJsonPath('data.period_days', 7);
        $res7->assertJsonPath('data.customers.total', 3); // super admin + 2 customers
        $res7->assertJsonPath('data.customers.active', 2);
        $res7->assertJsonPath('data.customers.inactive', 1);
        $res7->assertJsonPath('data.customers.unverified_email', 1);
        $res7->assertJsonPath('data.customers.new_in_period', 2); // super admin + activeCustomer
        $res7->assertJsonPath('data.business_accounts.total', 2);
        $res7->assertJsonPath('data.business_accounts.active', 1);
        $res7->assertJsonPath('data.business_accounts.suspended', 1);
        $res7->assertJsonPath('data.websites.total', 2);
        $res7->assertJsonPath('data.websites.published', 1);
        $res7->assertJsonPath('data.websites.draft', 1);
        $res7->assertJsonPath('data.websites.failed_generation', 1);
        $res7->assertJsonPath('data.websites.new_in_period', 1);

        $data = $res7->json('data');
        $this->assertCount(7, $data['customers']['series']);
        $this->assertCount(7, $data['websites']['series']);

        // Strictly no commercial / revenue / billing / ticket payloads in Fasa C
        $this->assertArrayNotHasKey('revenue', $data);
        $this->assertArrayNotHasKey('payments', $data);
        $this->assertArrayNotHasKey('subscriptions', $data);
        $this->assertArrayNotHasKey('tickets', $data);
        $this->assertArrayNotHasKey('accounting', $data);

        $pendingKeys = array_column($data['pending_actions'], 'key');
        $this->assertContains('unverified_customers', $pendingKeys);
        $this->assertContains('suspended_customers', $pendingKeys);
        $this->assertContains('suspended_business_accounts', $pendingKeys);
        $this->assertContains('draft_websites', $pendingKeys);
        $this->assertContains('failed_websites', $pendingKeys);

        $recent = collect($data['recent_customers'])->firstWhere('id', $activeCustomer->id);
        $this->assertNotNull($recent);
        $this->assertSame('Aisyah Digital Sdn Bhd', $recent['business_account']['name']);
        $this->assertSame(2, $recent['websites_count']);
        $this->assertSame(1, $recent['published_websites_count']);
        $this->assertSame(1, $recent['draft_websites_count']);

        $res30 = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/overview?days=30') // pragma: allowlist secret
            ->assertOk();
        $res30->assertJsonPath('data.customers.new_in_period', 3);
        $res30->assertJsonPath('data.websites.new_in_period', 2);
    }

    public function test_overview_allows_real_staff_roles_and_blocks_non_staff(): void
    {
        foreach (['SUPER_ADMIN', 'ADMIN', 'BILLING_ADMIN', 'SUPPORT'] as $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);
            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/overview') // pragma: allowlist secret
                ->assertOk()
                ->assertJsonPath('data.permissions.users', true)
                ->assertJsonPath('data.permissions.tenants', true)
                ->assertJsonPath('data.permissions.projects', true);
        }

        $customer = User::factory()->create(['account_status' => 'active', 'email_verified_at' => now()]);
        $customerToken = $customer->createToken('customer-api')->plainTextToken;
        $this->withHeaders($this->platformAdminHeadersForRequest($customerToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/overview') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_global_search_returns_only_customers_business_accounts_and_websites_with_permissions(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $customer = User::factory()->create([
            'name' => 'Farhan Bistro Owner',
            'email' => 'farhan@gosme-test.my',
            'account_status' => 'active',
        ]);
        $tenant = Tenant::query()->create([
            'name' => 'Farhan Kopi Enterprise',
            'slug' => 'farhan-kopi',
            'status' => 'active',
        ]);
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_farhan_1',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Laman Kopi Farhan',
        ]);
        $gen = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $project->project_id,
            'request_id' => (string) Str::uuid(),
            'status' => 'succeeded',
        ]);
        $rel = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'generation_id' => $gen->id,
            'output_sha256' => str_repeat('b', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/farhan',
            'total_bytes' => 2048,
            'created_by_user_id' => $customer->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'slug' => 'kopi-farhan',
            'parent_host' => 'gosme.my',
            'active_release_id' => $rel->id,
            'created_by_user_id' => $customer->id,
        ]);

        // Query too short -> empty results
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/search?q=f') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.customers', [])
            ->assertJsonPath('data.business_accounts', [])
            ->assertJsonPath('data.websites', []);

        // Matching query returns all 3 categories with direct links
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($superToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/search?q=farhan') // pragma: allowlist secret
            ->assertOk();

        $res->assertJsonPath('data.customers.0.id', $customer->id);
        $res->assertJsonPath('data.customers.0.href', '/users/'.$customer->id);
        $res->assertJsonPath('data.business_accounts.0.id', $tenant->id);
        $res->assertJsonPath('data.business_accounts.0.href', '/tenants/'.$tenant->id);
        $res->assertJsonPath('data.websites.0.project_id', $project->project_id);
        $res->assertJsonPath('data.websites.0.publication_status', 'published');
        $res->assertJsonPath('data.websites.0.public_url', 'https://kopi-farhan.gosme.my');
        $res->assertJsonPath('data.websites.0.href', '/projects?tenantId='.$tenant->id);

        // No commercial categories
        $this->assertArrayNotHasKey('payments', $res->json('data'));
        $this->assertArrayNotHasKey('promotions', $res->json('data'));
        $this->assertArrayNotHasKey('tickets', $res->json('data'));

        // Non-staff customer token must be rejected
        $nonStaffToken = $customer->createToken('customer-only')->plainTextToken;
        $this->withHeaders($this->platformAdminHeadersForRequest($nonStaffToken)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/search?q=farhan') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_overview_and_search_require_authentication(): void
    {
        $this->getJson('/api/platform/admin/overview')->assertUnauthorized(); // pragma: allowlist secret
        $this->getJson('/api/platform/admin/search?q=test')->assertUnauthorized(); // pragma: allowlist secret
    }
}
