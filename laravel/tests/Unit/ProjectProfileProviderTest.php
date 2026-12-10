<?php

namespace Tests\Unit;

use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\SiteRender\ProjectProfileProvider;
use App\Support\SiteRender\SiteRenderException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\TestCase;

class ProjectProfileProviderTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use RefreshDatabase;

    protected function tearDown(): void
    {
        \Mockery::close();
        parent::tearDown();
    }

    public function test_profile_json_uses_business_project_id_not_internal_uuid(): void
    {
        $businessId = 'proj-provider-biz';
        $this->authenticateForProject($businessId);
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();
        ProjectProfile::create([
            'project_id' => $project->id,
            'primary_email' => 'a@contoh.demo.invalid',
        ]);

        $json = (new ProjectProfileProvider)->profileJsonForProject($project);

        $this->assertSame($businessId, $json['project_id']);
        $this->assertNotSame($project->id, $json['project_id']);
    }

    public function test_missing_project_profiles_table_reports_clear_error(): void
    {
        Schema::shouldReceive('hasTable')->with('project_profiles')->andReturn(false);

        $this->authenticateForProject('proj-no-table');
        $project = Project::query()->where('project_id', 'proj-no-table')->firstOrFail();

        $this->expectException(SiteRenderException::class);
        $this->expectExceptionMessage('project_profiles table');

        (new ProjectProfileProvider)->profileJsonForProject($project);
    }
}