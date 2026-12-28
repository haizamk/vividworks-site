<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Generation;
use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminWebsitesManagementTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        config([
            'site-publishing.slug_prefix' => '',
            'site-publishing.reserved_slugs' => ['www', 'app', 'admin', 'api'],
            'site-publishing.r2.enabled' => false,
            'site-publishing.kv.enabled' => false,
        ]);
    }

    /**
     * @return array{0: User, 1: Tenant}
     */
    private function createCustomerWithTenant(string $name, string $email, string $bizName, string $slug): array
    {
        $owner = User::factory()->create([
            'name' => $name,
            'email' => $email,
            'account_status' => 'active',
            'email_verified_at' => now(),
        ]);
        $tenant = Tenant::query()->create([
            'slug' => $slug,
            'name' => $bizName,
            'status' => 'active',
        ]);
        TenantMembership::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $owner->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        return [$owner, $tenant];
    }

    public function test_global_index_supports_search_filters_sorting_and_pagination(): void
    {
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [$alice, $tenantA] = $this->createCustomerWithTenant('Alice Ahmad', 'alice@biz.my', 'Alice Studio', 'alice-studio');
        [$bob, $tenantB] = $this->createCustomerWithTenant('Bob Bakar', 'bob@auto.my', 'Bob Auto', 'bob-auto');

        $pubProject = Project::query()->create([
            'tenant_id' => $tenantA->id,
            'project_id' => 'site_alice_live',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Laman Alice Live',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $alice->id,
        ]);
        $unpubProject = Project::query()->create([
            'tenant_id' => $tenantA->id,
            'project_id' => 'site_alice_off',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Laman Alice Offline',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $alice->id,
        ]);
        $draftProject = Project::query()->create([
            'tenant_id' => $tenantB->id,
            'project_id' => 'site_bob_draft',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Bengkel Bob Draf',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $bob->id,
        ]);

        $relA = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantA->id,
            'project_id' => $pubProject->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('a', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/a',
            'total_bytes' => 1024,
            'created_by_user_id' => $alice->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantA->id,
            'project_id' => $pubProject->project_id,
            'slug' => 'alice-live',
            'parent_host' => 'gosme.my',
            'active_release_id' => $relA->id,
            'created_by_user_id' => $alice->id,
        ]);

        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantA->id,
            'project_id' => $unpubProject->project_id,
            'slug' => 'alice-off',
            'parent_host' => 'gosme.my',
            'active_release_id' => null,
            'created_by_user_id' => $alice->id,
        ]);

        Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $draftProject->project_id,
            'request_id' => 'req_bob_fail',
            'status' => 'failed',
            'accepted_at' => now(),
        ]);

        // Global list
        $all = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?per_page=10')
            ->assertOk()
            ->assertJsonCount(3, 'data');
        $this->assertNotEmpty($all->json('templates'));

        // Search by subdomain slug
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?q=alice-live')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.project_id', 'site_alice_live')
            ->assertJsonPath('data.0.owner.email', 'alice@biz.my')
            ->assertJsonPath('data.0.publication_status', 'published');

        // Search by customer email
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?q=bob@auto.my')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.project_id', 'site_bob_draft')
            ->assertJsonPath('data.0.latest_generation_status', 'failed');

        // Filter by publication_status
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?publication_status=unpublished')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.project_id', 'site_alice_off');

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?publication_status=draft')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.project_id', 'site_bob_draft');

        // Filter by generation_status=failed
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/projects?generation_status=failed')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.project_id', 'site_bob_draft');

        // Filter by tenant_id & sort by display_name asc
        $byTenant = $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson("/api/platform/admin/projects?tenant_id={$tenantA->id}&sort=display_name&dir=asc")
            ->assertOk()
            ->assertJsonCount(2, 'data');
        $this->assertSame('Laman Alice Live', $byTenant->json('data.0.display_name'));
    }

    public function test_show_returns_owner_business_account_distinct_statuses_and_logs_support_view(): void
    {
        [$owner, $tenant] = $this->createCustomerWithTenant('Siti Rahmah', 'siti@bakery.my', 'Rahmah Bakery', 'rahmah-bakery');
        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_rahmah',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Rahmah Bakery Web',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('b', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/rahmah',
            'total_bytes' => 2048,
            'created_by_user_id' => $owner->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'slug' => 'rahmah-bakery',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $owner->id,
        ]);

        [$supportUser, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/projects/'.$project->project_id)
            ->assertOk();

        $res->assertJsonPath('data.tenant.name', 'Rahmah Bakery');
        $res->assertJsonPath('data.owner.email', 'siti@bakery.my');
        $res->assertJsonPath('data.publication_status', 'published');
        $res->assertJsonPath('data.publication.public_url', 'https://rahmah-bakery.gosme.my');
        $res->assertJsonPath('data.releases_count', 1);
        $res->assertJsonPath('data.deletion_eligibility.can_delete', false);
        $res->assertJsonPath('data.lifecycle_capabilities.has_project_status_column', false);

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'support.project.viewed')
                ->where('actor_user_id', $supportUser->id)
                ->where('target_id', $project->id)
                ->where('metadata->project_id', $project->project_id)
                ->exists(),
        );
    }

    public function test_publish_and_unpublish_enforce_release_slug_permissions_and_audit(): void
    {
        [$adminUser, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        [$owner, $tenant] = $this->createCustomerWithTenant('Nizam Jalil', 'nizam@biz.my', 'Nizam Digital', 'nizam-digital');
        $projectNoRelease = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_norel',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Tanpa Release',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);

        // Cannot publish without release
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/projects/'.$projectNoRelease->project_id.'/publish', ['slug' => 'tanpa-release'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['release_id']);

        $project = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_nizam',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Nizam Utama',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $project->project_id,
            'generation_id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('c', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/nizam',
            'total_bytes' => 512,
            'created_by_user_id' => $owner->id,
        ]);

        // Unauthorized roles forbidden
        foreach ([$supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->postJson('/api/platform/admin/projects/'.$project->project_id.'/publish', ['slug' => 'nizam-live'])
                ->assertForbidden();
        }

        // Reserved slug rejected
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/projects/'.$project->project_id.'/publish', ['slug' => 'admin'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Valid publish
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/projects/'.$project->project_id.'/publish', [
                'slug' => 'nizam-live',
                'reason' => 'Semakan selesai',
            ])
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'published')
            ->assertJsonPath('data.publication.active_release_id', $release->id);

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'project.published')
                ->where('actor_user_id', $adminUser->id)
                ->where('target_id', $project->id)
                ->where('metadata->project_id', $project->project_id)
                ->exists(),
        );

        // Unauthorized unpublish forbidden
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->postJson('/api/platform/admin/projects/'.$project->project_id.'/unpublish')
            ->assertForbidden();

        // Valid unpublish keeps slug registry
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/projects/'.$project->project_id.'/unpublish', ['reason' => 'Penyelenggaraan'])
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'unpublished')
            ->assertJsonPath('data.publication.slug', 'nizam-live')
            ->assertJsonPath('data.publication.active_release_id', null);

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'project.unpublished')
                ->where('target_id', $project->id)
                ->where('metadata->project_id', $project->project_id)
                ->exists(),
        );

        // Re-publish reuses existing slug without needing slug param
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/projects/'.$project->project_id.'/publish')
            ->assertOk()
            ->assertJsonPath('data.publication_status', 'published')
            ->assertJsonPath('data.publication.slug', 'nizam-live');
    }

    public function test_safe_delete_and_super_admin_force_delete_for_websites(): void
    {
        [, $superToken] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        [$owner, $tenant] = $this->createCustomerWithTenant('Faris Hamdan', 'faris@biz.my', 'Faris Services', 'faris-services');

        // Blocked project with release + publication
        $liveProject = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_faris_live',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Faris Live',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);
        $liveGenId = (string) Str::uuid();
        Generation::query()->create([
            'id' => $liveGenId,
            'project_id' => $liveProject->project_id,
            'request_id' => 'req_faris_live',
            'status' => 'completed',
            'accepted_at' => now(),
        ]);
        $release = SiteRelease::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $liveProject->project_id,
            'generation_id' => $liveGenId,
            'output_sha256' => str_repeat('d', 64),
            'manifest' => ['files' => []],
            'storage_prefix' => 'releases/faris',
            'total_bytes' => 512,
            'created_by_user_id' => $owner->id,
        ]);
        SitePublication::query()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'project_id' => $liveProject->project_id,
            'slug' => 'faris-live',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
            'created_by_user_id' => $owner->id,
        ]);

        // Safe delete blocked for SUPER_ADMIN when dependencies exist
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$liveProject->project_id)
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['project']);
        $this->assertDatabaseHas('projects', ['project_id' => $liveProject->project_id]);

        // Force delete requires reason
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$liveProject->project_id, ['force' => true])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['reason']);

        // Project with full generation chain (attempts + contexts + outbox + audit)
        $genProject = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_faris_gen',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Faris Gen',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);
        $genId = (string) Str::uuid();
        $attemptId = (string) Str::uuid();
        Generation::query()->create([
            'id' => $genId,
            'project_id' => $genProject->project_id,
            'request_id' => 'req_faris_1',
            'status' => 'completed',
            'accepted_at' => now(),
        ]);
        DB::table('generation_attempts')->insert([
            'id' => $attemptId,
            'generation_id' => $genId,
            'attempt_number' => 1,
            'status' => 'completed',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('generations')
            ->where('id', $genId)
            ->update(['current_attempt_id' => $attemptId]);
        DB::table('generation_contexts')->insert([
            'generation_id' => $genId,
            'project_id' => $genProject->project_id,
            'request_id' => 'req_faris_1',
            'page_count' => 1,
            'active_templates' => json_encode(['minimal-clean']),
            'media_allowlist' => json_encode([]),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('generation_outbox')->insert([
            'id' => (string) Str::uuid(),
            'attempt_id' => $attemptId,
            'state' => 'sent',
            'body' => json_encode([]),
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        DB::table('generation_audit_events')->insert([
            'id' => (string) Str::uuid(),
            'event' => 'completed',
            'generation_id' => $genId,
            'attempt_id' => $attemptId,
            'context' => json_encode([]),
            'created_at' => now(),
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$genProject->project_id)
            ->assertUnprocessable();
        $this->assertDatabaseHas('projects', ['project_id' => $genProject->project_id]);

        // Empty draft project
        $emptyProject = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_faris_empty',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Faris Draf Kosong',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);

        // Non-SUPER_ADMIN roles (including ADMIN) are strictly forbidden from deleting
        foreach ([$adminToken, $supportToken, $billingToken] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/projects/'.$emptyProject->project_id)
                ->assertForbidden();
            $this->withHeaders($this->platformAdminHeadersForRequest($token))
                ->deleteJson('/api/platform/admin/projects/'.$genProject->project_id, [
                    'force' => true,
                    'reason' => 'Cuba padam paksa oleh bukan super admin',
                ])
                ->assertForbidden();
        }
        $this->assertDatabaseHas('projects', ['project_id' => $emptyProject->project_id]);

        // SUPER_ADMIN safe delete succeeds on empty project
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$emptyProject->project_id, ['reason' => 'Draf kosong'])
            ->assertOk();

        $this->assertDatabaseMissing('projects', ['project_id' => $emptyProject->project_id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id]);
        $this->assertDatabaseHas('tenants', ['id' => $tenant->id]);
        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'project.deleted')
                ->where('target_id', $emptyProject->id)
                ->where('metadata->project_id', $emptyProject->project_id)
                ->where('metadata->reason', 'Draf kosong')
                ->exists(),
        );

        // SUPER_ADMIN force delete succeeds on projects with generations & live publications
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$genProject->project_id, [
                'force' => true,
                'reason' => 'Pembersihan projek ujian',
            ])
            ->assertOk();
        $this->assertDatabaseMissing('projects', ['project_id' => $genProject->project_id]);
        $this->assertDatabaseMissing('generations', ['id' => $genId]);
        $this->assertDatabaseMissing('generation_attempts', ['id' => $attemptId]);
        $this->assertDatabaseMissing('generation_contexts', ['generation_id' => $genId]);
        $this->assertDatabaseMissing('generation_outbox', ['attempt_id' => $attemptId]);
        $this->assertDatabaseMissing('generation_audit_events', ['generation_id' => $genId]);

        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$liveProject->project_id, [
                'force' => true,
                'reason' => 'Pembersihan laman live ujian',
            ])
            ->assertOk();
        $this->assertDatabaseMissing('projects', ['project_id' => $liveProject->project_id]);
        $this->assertDatabaseMissing('site_publications', ['project_id' => $liveProject->project_id]);
        $this->assertDatabaseMissing('site_releases', ['project_id' => $liveProject->project_id]);
        $this->assertDatabaseHas('users', ['id' => $owner->id]);
        $this->assertDatabaseHas('tenants', ['id' => $tenant->id]);

        // Active in-flight generation blocks even force delete
        $runningProject = Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_faris_running',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Faris Running',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $owner->id,
        ]);
        Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $runningProject->project_id,
            'request_id' => 'req_faris_run',
            'status' => 'processing',
            'accepted_at' => now(),
        ]);
        $this->withHeaders($this->platformAdminHeadersForRequest($superToken))
            ->deleteJson('/api/platform/admin/projects/'.$runningProject->project_id, [
                'force' => true,
                'reason' => 'Cuba padam semasa aktif',
            ])
            ->assertUnprocessable();
        $this->assertDatabaseHas('projects', ['project_id' => $runningProject->project_id]);
    }
}
