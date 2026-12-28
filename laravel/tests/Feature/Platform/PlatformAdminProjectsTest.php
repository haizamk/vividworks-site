<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\Project;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminProjectsTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

    private function tenantWithSubscription(): Tenant
    {
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'P', 'status' => 'active']);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        return $tenant;
    }

    public function test_read_roles_can_list_and_view_projects(): void
    {
        $tenant = $this->tenantWithSubscription();
        $project = Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_alpha',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Alpha',
        ]);

        [, $t1] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        [, $t2] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $t3] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $t4] = $this->createPlatformStaffUser('SUPPORT');
        foreach ([$t1, $t2, $t3, $t4] as $token) {
            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/tenants/'.$tenant->id.'/projects') // pragma: allowlist secret
                ->assertOk()
                ->assertJsonPath('data.0.project_id', 'site_alpha');
            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/projects/'.$project->project_id) // pragma: allowlist secret
                ->assertOk();
        }
    }

    public function test_admin_can_mutate_projects_support_cannot(): void // pragma: allowlist secret
    {
        $tenant = $this->tenantWithSubscription();
        [, $admin] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $support] = $this->createPlatformStaffUser('SUPPORT');

        $create = $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/projects', [ // pragma: allowlist secret
                'display_name' => 'New',
                'selected_template_id' => 'sajian-signature',
            ]);
        $create->assertCreated();
        $projectId = $create->json('data.project_id');

        $this->withHeaders($this->platformAdminHeadersForRequest($support)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/projects', [ // pragma: allowlist secret
                'display_name' => 'X',
                'selected_template_id' => 'sajian-signature',
            ])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->patchJson('/api/platform/admin/projects/'.$projectId, ['display_name' => 'Renamed']) // pragma: allowlist secret
            ->assertOk();

        // Non-SUPER_ADMIN (ADMIN) is forbidden from deleting projects
        $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/projects/'.$projectId) // pragma: allowlist secret
            ->assertForbidden();
        $this->assertTrue(Project::query()->where('project_id', $projectId)->exists());

        // SUPER_ADMIN can delete empty projects
        [, $superAdmin] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret
        $this->withHeaders($this->platformAdminHeadersForRequest($superAdmin)) // pragma: allowlist secret
            ->deleteJson('/api/platform/admin/projects/'.$projectId) // pragma: allowlist secret
            ->assertOk();

        $this->assertFalse(Project::query()->where('project_id', $projectId)->exists());
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'project.deleted')->exists());
    }
}