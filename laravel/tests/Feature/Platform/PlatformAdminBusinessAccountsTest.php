<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminBusinessAccountsTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_index_supports_search_status_filter_sorting_pagination_and_real_counts(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret

        $alice = User::factory()->create(['name' => 'Alice Ahmad', 'email' => 'alice@biz.my', 'account_status' => 'active']);
        $bob = User::factory()->create(['name' => 'Bob Bakar', 'email' => 'bob@auto.my', 'account_status' => 'active']);

        $tAlice = Tenant::query()->create(['name' => 'Alice Studio', 'slug' => 'alice-studio', 'status' => 'active']);
        $tBob = Tenant::query()->create(['name' => 'Bob Auto', 'slug' => 'bob-auto', 'status' => 'suspended']);

        TenantMembership::query()->create(['tenant_id' => $tAlice->id, 'user_id' => $alice->id, 'role' => 'owner', 'joined_at' => now()]);
        TenantMembership::query()->create(['tenant_id' => $tBob->id, 'user_id' => $bob->id, 'role' => 'owner', 'joined_at' => now()]);

        $proj = Project::query()->create([
            'tenant_id' => $tAlice->id,
            'project_id' => 'site_alice_1',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Alice Live',
            'created_by_user_id' => $alice->id,
        ]);
        $rel = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tAlice->id,
            'project_id' => $proj->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('a', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/a',
            'total_bytes' => 512,
            'created_by_user_id' => $alice->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tAlice->id,
            'project_id' => $proj->project_id,
            'slug' => 'alice-live',
            'parent_host' => 'gosme.my',
            'active_release_id' => $rel->id,
            'created_by_user_id' => $alice->id,
        ]);

        // Search by owner email
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/tenants?q=alice@biz.my')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $row = $res->json('data.0');
        $this->assertSame($tAlice->id, $row['id']);
        $this->assertSame('alice@biz.my', $row['owner']['email']);
        $this->assertSame(1, $row['websites_count']);
        $this->assertSame(1, $row['published_websites_count']);

        // Filter by suspended
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/tenants?status=suspended')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $tBob->id);

        // Sort ascending by name
        $sorted = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/tenants?sort=name&dir=asc&per_page=10')
            ->assertOk();
        $this->assertSame('Alice Studio', $sorted->json('data.0.name'));
    }

    public function test_show_returns_owner_members_websites_activity_and_logs_support_view(): void
    {
        $owner = User::factory()->create(['name' => 'Siti Rahmah', 'email' => 'siti@bakery.my', 'account_status' => 'active']);
        $tenant = Tenant::query()->create(['name' => 'Rahmah Bakery', 'slug' => 'rahmah-bakery', 'status' => 'active']);
        TenantMembership::query()->create(['tenant_id' => $tenant->id, 'user_id' => $owner->id, 'role' => 'owner', 'joined_at' => now()]);
        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_rahmah_draft',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Rahmah Draf',
            'created_by_user_id' => $owner->id,
        ]);

        [$supportUser, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/tenants/'.$tenant->id)
            ->assertOk();

        $res->assertJsonPath('data.owner.email', 'siti@bakery.my');
        $res->assertJsonCount(1, 'data.members');
        $res->assertJsonCount(1, 'data.websites');
        $res->assertJsonPath('data.websites.0.publication_status', 'draft');
        $res->assertJsonPath('data.deletion_eligibility.can_delete', false);

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'support.tenant.viewed')
                ->where('actor_user_id', $supportUser->id)
                ->where('target_id', $tenant->id)
                ->exists(),
        );
    }

    public function test_create_business_account_links_owner_without_creating_subscription(): void
    {
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        $owner = User::factory()->create(['name' => 'Nizam Jalil', 'email' => 'nizam@contoh.my']);

        // Unauthorized roles forbidden
        foreach ([$supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->postJson('/api/platform/admin/tenants', [
                    'name' => 'Blocked Biz',
                    'owner_user_id' => $owner->id,
                ])
                ->assertForbidden();
        }

        // Invalid owner rejected
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/tenants', [
                'name' => 'Bad Owner Biz',
                'owner_user_id' => (string) Str::uuid(),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['owner_user_id']);

        // Valid creation creates Tenant + owner membership ONLY (0 subscriptions!)
        $created = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/tenants', [
                'name' => 'Nizam Digital Solution',
                'slug' => 'nizam-digital',
                'owner_user_id' => $owner->id,
            ])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'nizam-digital')
            ->assertJsonPath('data.status', 'active');

        $tenantId = $created->json('data.id');
        $this->assertDatabaseHas('tenant_memberships', [
            'tenant_id' => $tenantId,
            'user_id' => $owner->id,
            'role' => 'owner',
        ]);
        $this->assertSame(0, Subscription::query()->where('tenant_id', $tenantId)->count());
        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'tenant.created')
                ->where('actor_user_id', $adminUser->id)
                ->where('target_id', $tenantId)
                ->exists(),
        );

        // Duplicate slug rejected
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/tenants', [
                'name' => 'Dup Slug Biz',
                'slug' => 'nizam-digital',
                'owner_user_id' => $owner->id,
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);
    }

    public function test_edit_name_slug_and_status_keep_customer_and_publication_independent(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $owner = User::factory()->create(['account_status' => 'active']);
        $tenant = Tenant::query()->create(['name' => 'Old Name', 'slug' => 'old-slug', 'status' => 'active']);
        TenantMembership::query()->create(['tenant_id' => $tenant->id, 'user_id' => $owner->id, 'role' => 'owner', 'joined_at' => now()]);

        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_indep',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Indep Web',
            'created_by_user_id' => $owner->id,
        ]);
        $rel = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('b', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/b',
            'total_bytes' => 512,
            'created_by_user_id' => $owner->id,
        ]);
        $pub = SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'slug' => 'indep-web',
            'parent_host' => 'gosme.my',
            'active_release_id' => $rel->id,
            'created_by_user_id' => $owner->id,
        ]);

        // Edit name, slug and suspend tenant
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->patchJson('/api/platform/admin/tenants/'.$tenant->id, [
                'name' => 'New Name',
                'slug' => 'new-slug',
                'status' => 'suspended',
                'reason' => 'Semakan operasi',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'New Name')
            ->assertJsonPath('data.slug', 'new-slug')
            ->assertJsonPath('data.status', 'suspended');

        // Customer account & website publication remain untouched!
        $this->assertSame('active', $owner->fresh()->account_status);
        $this->assertSame($rel->id, $pub->fresh()->active_release_id);
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'tenant.updated')->where('target_id', $tenant->id)->exists());
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'tenant.status_changed')->where('target_id', $tenant->id)->exists());
    }

    public function test_safe_delete_and_super_admin_force_delete_for_business_accounts(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [$superOwner] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $owner = User::factory()->create(['email' => 'keepme@biz.my']);

        // 1. Blocked by project on safe delete
        $tProj = Tenant::query()->create(['name' => 'Has Project', 'slug' => 'has-proj', 'status' => 'active']);
        Project::query()->create(['tenant_id' => $tProj->id, 'project_id' => 'p_block', 'public_id' => (string) Str::uuid(), 'display_name' => 'P']);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))->deleteJson('/api/platform/admin/tenants/'.$tProj->id)->assertUnprocessable();

        // 2. Blocked by subscription on safe delete
        $tSub = Tenant::query()->create(['name' => 'Has Sub', 'slug' => 'has-sub', 'status' => 'active']);
        Subscription::query()->create(['tenant_id' => $tSub->id, 'plan_code' => 'grow', 'status' => 'active']);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))->deleteJson('/api/platform/admin/tenants/'.$tSub->id)->assertUnprocessable();

        // 3. Blocked by support ticket on safe delete
        $tTicket = Tenant::query()->create(['name' => 'Has Ticket', 'slug' => 'has-ticket', 'status' => 'active']);
        DB::table('support_tickets')->insert([
            'id' => (string) Str::uuid(),
            'ticket_code' => 'GSM-7788',
            'tenant_id' => $tTicket->id,
            'customer_email' => 't@biz.my',
            'subject' => 'Bantuan',
            'status' => 'open',
            'priority' => 'normal',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))->deleteJson('/api/platform/admin/tenants/'.$tTicket->id)->assertUnprocessable();

        // 4. Blocked by hosting usage on safe delete
        $tHost = Tenant::query()->create(['name' => 'Has Hosting', 'slug' => 'has-host', 'status' => 'active']);
        DB::table('tenant_hosting_usage')->insert([
            'tenant_id' => $tHost->id,
            'disk_used_bytes' => 1024,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))->deleteJson('/api/platform/admin/tenants/'.$tHost->id)->assertUnprocessable();

        // 5. Empty business account owned by customer & Super Admin
        $tEmpty = Tenant::query()->create(['name' => 'Empty Biz', 'slug' => 'empty-biz', 'status' => 'closed']);
        TenantMembership::query()->create(['tenant_id' => $tEmpty->id, 'user_id' => $owner->id, 'role' => 'owner', 'joined_at' => now()]);
        TenantMembership::query()->create(['tenant_id' => $tEmpty->id, 'user_id' => $superOwner->id, 'role' => 'member', 'joined_at' => now()]);

        // Non-SUPER_ADMIN roles (including ADMIN) are forbidden from deleting tenants
        foreach ([$adminToken, $supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/tenants/'.$tEmpty->id)
                ->assertForbidden();
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/tenants/'.$tProj->id, [
                    'force' => true,
                    'reason' => 'Cuba padam paksa',
                ])
                ->assertForbidden();
        }

        // Safe delete succeeds for SUPER_ADMIN; BOTH customer & Super Admin remain intact!
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/tenants/'.$tEmpty->id, ['reason' => 'Akaun kosong'])
            ->assertOk()
            ->assertJsonPath('deleted_tenant_id', $tEmpty->id);

        $this->assertDatabaseMissing('tenants', ['id' => $tEmpty->id]);
        $this->assertDatabaseMissing('tenant_memberships', ['tenant_id' => $tEmpty->id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'account_status' => 'active']);
        $this->assertDatabaseHas('users', ['id' => $superOwner->id, 'account_status' => 'active']);
        $this->assertDatabaseHas('platform_staff', ['user_id' => $superOwner->id, 'platform_role' => 'SUPER_ADMIN', 'status' => 'active']);
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'tenant.deleted')->where('target_id', $tEmpty->id)->exists());

        // Force delete cascades project + subscriptions + memberships, keeping owner user intact
        TenantMembership::query()->create(['tenant_id' => $tProj->id, 'user_id' => $owner->id, 'role' => 'owner', 'joined_at' => now()]);
        Subscription::query()->create(['tenant_id' => $tProj->id, 'plan_code' => 'starter', 'status' => 'active']);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/tenants/'.$tProj->id, [
                'force' => true,
                'reason' => 'Pembersihan akaun perniagaan ujian',
            ])
            ->assertOk();
        $this->assertDatabaseMissing('tenants', ['id' => $tProj->id]);
        $this->assertDatabaseMissing('projects', ['project_id' => 'p_block']);
        $this->assertDatabaseMissing('subscriptions', ['tenant_id' => $tProj->id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'account_status' => 'active']);
    }
}
