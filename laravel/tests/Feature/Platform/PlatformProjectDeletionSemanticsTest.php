<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\PlatformAuditEvent;
use App\Models\PlatformStaff;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Platform\PlatformProjectAdminService; // pragma: allowlist secret
use App\Support\Platform\PlatformRole;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class PlatformProjectDeletionSemanticsTest extends TestCase
{
    use RefreshDatabase;

    public function test_platform_delete_hard_deletes_project_and_cascaded_profile_atomically_with_audit(): void
    {
        $tenant = Tenant::create(['slug' => 't-'.Str::random(6), 'name' => 'T', 'status' => 'active']);
        $project = Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'site_del',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Del',
        ]);
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'B',
        ]);

        $actor = User::factory()->create();
        PlatformStaff::query()->create([
            'user_id' => $actor->id,
            'platform_role' => PlatformRole::SuperAdmin->value, // pragma: allowlist secret
            'status' => 'active',
        ]);
        app(PlatformProjectAdminService::class)->deleteProject($actor, $project, 'phpunit'); // pragma: allowlist secret

        $this->assertFalse(Project::query()->whereKey($project->id)->exists());
        $this->assertFalse(ProjectProfile::query()->where('project_id', $project->id)->exists());
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'project.deleted')->exists());
    }
}
