<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Console\Commands\PlatformBootstrapSuperAdmin;
use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminCustomersManagementTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    public function test_index_supports_search_filters_sorting_pagination_and_real_counts(): void
    {
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $adminUser->forceFill(['name' => 'Zara Admin'])->save();

        $alice = User::factory()->create([
            'name' => 'Alice Ahmad',
            'email' => 'alice@example.my',
            'account_status' => 'active',
            'email_verified_at' => now(),
        ]);
        $alice->forceFill(['created_at' => now()->subDays(10)])->save();

        $bob = User::factory()->create([
            'name' => 'Bob Bakar',
            'email' => 'bob@example.my',
            'account_status' => 'suspended',
            'email_verified_at' => null,
        ]);
        $bob->forceFill(['created_at' => now()->subDays(2)])->save();

        $tenant = Tenant::query()->create([
            'slug' => 'alice-biz',
            'name' => 'Alice Studio',
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $alice->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $publishedProject = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_alice_pub',
            'public_id' => 'pub_alice_pub',
            'display_name' => 'Laman Alice Live',
            'created_by_user_id' => $alice->id,
        ]);
        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_alice_draft',
            'public_id' => 'pub_alice_draft',
            'display_name' => 'Laman Alice Draf',
            'created_by_user_id' => $alice->id,
        ]);

        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $publishedProject->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('a', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/test',
            'total_bytes' => 1024,
            'created_by_user_id' => $alice->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $publishedProject->project_id,
            'slug' => 'alice-live',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $alice->id,
        ]);

        PlatformAuditEvent::query()->create([
            'actor_user_id' => User::query()->where('email', '!=', $alice->email)->first()->id,
            'action' => 'customer.user.updated',
            'target_type' => 'user',
            'target_id' => $alice->id,
            'metadata' => ['changes' => ['name' => 'Alice Ahmad']],
        ]);

        // Search by name
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/users?q=alice')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $row = $res->json('data.0');
        $this->assertSame($alice->id, $row['id']);
        $this->assertSame(1, $row['business_accounts_count']);
        $this->assertSame(2, $row['websites_count']);
        $this->assertSame(1, $row['published_websites_count']);
        $this->assertSame(1, $row['draft_websites_count']);
        $this->assertNotNull($row['last_activity_at']);
        $this->assertFalse($row['is_protected_super_admin']);

        // Filter by suspended + unverified
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/users?account_status=suspended&email_verified=unverified')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $bob->id);

        // Date range filter
        $from = now()->subDays(4)->format('Y-m-d');
        $to = now()->subDays(1)->format('Y-m-d');
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson("/api/platform/admin/users?from={$from}&to={$to}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $bob->id);

        // Sort ascending by name
        $sorted = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/users?sort=name&dir=asc&per_page=10')
            ->assertOk();
        $names = array_column($sorted->json('data'), 'name');
        $this->assertSame('Alice Ahmad', $names[0]);
    }

    public function test_show_returns_business_accounts_websites_activity_and_deletion_eligibility(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        $customer = User::factory()->create([
            'name' => 'Siti Rahmah',
            'email' => 'siti@biz.my',
            'account_status' => 'active',
            'email_verified_at' => now(),
        ]);

        $tenant = Tenant::query()->create([
            'slug' => 'rahmah-bakery',
            'name' => 'Rahmah Bakery',
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $customer->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $projPub = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_siti_pub',
            'public_id' => 'pub_siti_pub',
            'display_name' => 'Rahmah Bakery Web',
            'created_by_user_id' => $customer->id,
        ]);
        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj_siti_draft',
            'public_id' => 'pub_siti_draft',
            'display_name' => 'Rahmah Raya Promo',
            'created_by_user_id' => $customer->id,
        ]);

        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $projPub->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('b', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/siti',
            'total_bytes' => 2048,
            'created_by_user_id' => $customer->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $projPub->project_id,
            'slug' => 'rahmah-bakery',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $customer->id,
        ]);

        $response = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/users/'.$customer->id)
            ->assertOk()
            ->assertJsonMissing(['password']);

        $response->assertJsonPath('data.tenant_memberships.0.tenant_id', $tenant->id);
        $response->assertJsonPath('data.tenant_memberships.0.websites_count', 2);
        $response->assertJsonCount(2, 'data.websites');
        $response->assertJsonPath('data.deletion_eligibility.can_delete', false);
        $response->assertJsonPath('data.deletion_eligibility.counts.business_accounts', 1);
        $response->assertJsonPath('data.deletion_eligibility.counts.websites', 2);
        $response->assertJsonPath('data.deletion_eligibility.counts.published_websites', 1);

        $websitesById = collect($response->json('data.websites'))->keyBy('project_id');
        $this->assertSame('published', $websitesById['proj_siti_pub']['publication_status']);
        $this->assertSame('https://rahmah-bakery.gosme.my', $websitesById['proj_siti_pub']['public_url']);
        $this->assertSame('draft', $websitesById['proj_siti_draft']['publication_status']);
        $this->assertNull($websitesById['proj_siti_draft']['public_url']);
    }

    public function test_manual_customer_creation_permissions_validation_and_audit(): void
    {
        Notification::fake();

        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        // Unauthorized roles blocked
        foreach ([$billingToken, $supportToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->postJson('/api/platform/admin/users', [
                    'name' => 'Blocked User',
                    'email' => 'blocked@example.my',
                    'password' => 'StrongPass123!',
                ])
                ->assertForbidden();
        }

        // ADMIN succeeds and normalizes email
        $created = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/users', [
                'name' => 'Nizam Jalil',
                'email' => '  Nizam.Jalil@Contoh.MY  ',
                'password' => 'StrongPass123!',
                'mark_email_verified' => true,
            ])
            ->assertCreated()
            ->assertJsonMissing(['password'])
            ->assertJsonPath('data.email', 'nizam.jalil@contoh.my')
            ->assertJsonPath('data.account_status', 'active')
            ->assertJsonPath('data.email_verified', true);

        $createdId = $created->json('data.id');
        $user = User::query()->findOrFail($createdId);
        $this->assertTrue(Hash::check('StrongPass123!', $user->password));

        $audit = PlatformAuditEvent::query()
            ->where('action', 'customer.user.created')
            ->where('target_id', $createdId)
            ->first();
        $this->assertNotNull($audit);
        $this->assertSame($adminUser->id, $audit->actor_user_id);
        $this->assertArrayNotHasKey('password', $audit->metadata ?? []);

        // Duplicate email (different casing) rejected with 422
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->postJson('/api/platform/admin/users', [
                'name' => 'Duplicate User',
                'email' => 'NIZAM.JALIL@contoh.my',
                'password' => 'AnotherPass123!',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }

    public function test_activate_and_deactivate_permissions_and_status_independence(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        $customer = User::factory()->create(['account_status' => 'active']);
        $tenant = Tenant::query()->create(['slug' => 'indep-biz', 'name' => 'Indep Biz', 'status' => 'active']);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $customer->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        // Unauthorized roles blocked
        foreach ([$supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->postJson('/api/platform/admin/users/'.$customer->id.'/suspend')
                ->assertForbidden();
        }

        // Suspend customer does NOT change tenant status
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/users/'.$customer->id.'/suspend', ['reason' => 'Semakan keselamatan'])
            ->assertOk()
            ->assertJsonPath('data.account_status', 'suspended');

        $this->assertSame('suspended', $customer->fresh()->account_status);
        $this->assertSame('active', $tenant->fresh()->status);

        // Reactivate customer
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/users/'.$customer->id.'/unsuspend', ['reason' => 'Disahkan semula'])
            ->assertOk()
            ->assertJsonPath('data.account_status', 'active');

        $this->assertSame('active', $customer->fresh()->account_status);
    }

    public function test_protected_super_admin_cannot_be_deleted_by_admin_or_super_admin(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [$activeSuper] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $inactiveSuper = User::factory()->create(['email' => 'inactive-sa@gosme.my', 'account_status' => 'active']);
        PlatformStaff::query()->create([
            'user_id' => $inactiveSuper->id,
            'platform_role' => 'SUPER_ADMIN', // pragma: allowlist secret
            'status' => 'inactive',
        ]);

        $designated = User::factory()->create([
            'email' => PlatformBootstrapSuperAdmin::DESIGNATED_EMAIL,
            'account_status' => 'active',
        ]);

        foreach ([$activeSuper, $inactiveSuper, $designated] as $target) {
            $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
                ->deleteJson('/api/platform/admin/users/'.$target->id)
                ->assertForbidden();

            $this->assertDatabaseHas('users', ['id' => $target->id]);
            $this->assertTrue(
                PlatformAuditEvent::query()
                    ->where('action', 'platform_staff.protected_super_admin_blocked')
                    ->where('target_id', $target->id)
                    ->where('metadata->operation', 'customer.user.delete')
                    ->exists(),
            );

            // Even another SUPER_ADMIN cannot delete a protected Super Admin
            $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
                ->deleteJson('/api/platform/admin/users/'.$target->id)
                ->assertForbidden();
        }
    }

    public function test_safe_delete_and_super_admin_force_delete_for_customers(): void
    {
        [$superActor, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        // 1. Self delete blocked even for SUPER_ADMIN
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$superActor->id)
            ->assertForbidden();

        // 2. Customer with sole-owned tenant + website + subscription blocked on safe delete
        $withTenant = User::factory()->create(['email' => 'sole-owner@example.my']);
        $tenant = Tenant::query()->create(['slug' => 'blocked-del', 'name' => 'Blocked Del', 'status' => 'active']);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $withTenant->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'sole_proj_1',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Sole Website',
            'created_by_user_id' => $withTenant->id,
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$withTenant->id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user']);
        $this->assertDatabaseHas('users', ['id' => $withTenant->id]);

        // 3. Customer with subscription blocked on safe delete
        Subscription::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'status' => 'active',
        ]);
        $detailWithSub = $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/users/'.$withTenant->id)
            ->assertOk();
        $this->assertGreaterThanOrEqual(1, $detailWithSub->json('data.deletion_eligibility.counts.subscriptions'));
        $this->assertTrue($detailWithSub->json('data.deletion_eligibility.can_force_delete'));

        // 4. Customer with support ticket blocked on safe delete (even without tenant)
        $withTicket = User::factory()->create();
        DB::table('support_tickets')->insert([
            'id' => (string) Str::uuid(),
            'ticket_code' => 'GSM-9991',
            'user_id' => $withTicket->id,
            'customer_email' => $withTicket->email,
            'subject' => 'Bantuan ujian',
            'status' => 'open',
            'priority' => 'normal',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$withTicket->id)
            ->assertUnprocessable();
        $this->assertDatabaseHas('users', ['id' => $withTicket->id]);

        // 5. Platform staff user blocked even on force delete
        [$staffUser] = $this->createPlatformStaffUser('SUPPORT');
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$staffUser->id, [
                'force' => true,
                'reason' => 'Cuba padam staf platform',
            ])
            ->assertUnprocessable();
        $this->assertDatabaseHas('users', ['id' => $staffUser->id]);

        // 6. Non-SUPER_ADMIN roles (including ADMIN) forbidden from deleting customers
        $emptyCustomer = User::factory()->create(['email' => 'empty-del@example.my', 'name' => 'Akaun Kosong']);
        $emptyCustomer->createToken('customer-session');

        foreach ([$adminToken, $supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/users/'.$emptyCustomer->id)
                ->assertForbidden();
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/users/'.$withTenant->id, [
                    'force' => true,
                    'reason' => 'Cuba padam paksa oleh bukan super admin',
                ])
                ->assertForbidden();
        }
        $this->assertDatabaseHas('users', ['id' => $emptyCustomer->id]);

        // 7. Empty customer IS eligible and safely deleted by SUPER_ADMIN with audit event
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->getJson('/api/platform/admin/users/'.$emptyCustomer->id)
            ->assertOk()
            ->assertJsonPath('data.deletion_eligibility.can_delete', true);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$emptyCustomer->id, ['reason' => 'Dicipta secara tidak sengaja'])
            ->assertOk()
            ->assertJsonPath('deleted_user_id', $emptyCustomer->id);

        $this->assertDatabaseMissing('users', ['id' => $emptyCustomer->id]);
        $this->assertSame(0, DB::table('personal_access_tokens')->where('tokenable_id', $emptyCustomer->id)->count());
        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'customer.user.deleted')
                ->where('target_id', $emptyCustomer->id)
                ->where('actor_user_id', $superActor->id)
                ->exists(),
        );

        // 8. Force delete removes customer + sole-owned tenant + website + subscription, keeping other users intact
        $otherMember = User::factory()->create(['email' => 'keep-other@example.my']);
        $sharedTenant = Tenant::query()->create(['slug' => 'shared-biz', 'name' => 'Shared Biz', 'status' => 'active']);
        TenantMembership::query()->create(['tenant_id' => $sharedTenant->id, 'user_id' => $withTenant->id, 'role' => 'owner', 'joined_at' => now()]);
        TenantMembership::query()->create(['tenant_id' => $sharedTenant->id, 'user_id' => $otherMember->id, 'role' => 'member', 'joined_at' => now()]);
        $sharedProject = Project::query()->create([
            'tenant_id' => $sharedTenant->id,
            'project_id' => 'shared_proj_keep',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Shared Site Keep',
            'created_by_user_id' => $withTenant->id,
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/users/'.$withTenant->id, [
                'force' => true,
                'reason' => 'Pembersihan akaun ujian',
            ])
            ->assertOk();

        $this->assertDatabaseMissing('users', ['id' => $withTenant->id]);
        $this->assertDatabaseMissing('tenants', ['id' => $tenant->id]);
        $this->assertDatabaseMissing('projects', ['project_id' => 'sole_proj_1']);
        $this->assertDatabaseMissing('subscriptions', ['tenant_id' => $tenant->id]);

        // Shared tenant + its website + other member stay intact!
        $this->assertDatabaseHas('users', ['id' => $otherMember->id]);
        $this->assertDatabaseHas('tenants', ['id' => $sharedTenant->id]);
        $this->assertDatabaseHas('projects', ['project_id' => $sharedProject->project_id]);
        $this->assertDatabaseMissing('tenant_memberships', ['tenant_id' => $sharedTenant->id, 'user_id' => $withTenant->id]);
        $this->assertDatabaseHas('tenant_memberships', ['tenant_id' => $sharedTenant->id, 'user_id' => $otherMember->id]);
    }
}
