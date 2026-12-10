<?php

namespace Tests\Feature;

use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\ProjectProfile\ProjectProfileData;
use App\Support\ProjectProfile\ProjectProfileRules;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\TestCase;

class ProjectProfileTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use RefreshDatabase;

    public function test_project_without_profile_remains_valid_and_maps_to_renderer_json(): void
    {
        $businessId = 'proj-no-profile';
        $this->authenticateForProject($businessId);
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();

        $this->assertNull($project->profile);

        $json = ProjectProfileData::toRendererProfileJson($project);
        $this->assertSame($businessId, $json['project_id']);
        $this->assertSame('Test project', $json['display_name']);
        $this->assertNull($json['primary_whatsapp']);
        $this->assertNull($json['primary_email']);
    }

    public function test_project_can_have_one_profile_and_maps_to_renderer_json(): void
    {
        $businessId = 'proj-with-profile';
        $this->authenticateForProject($businessId);
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();

        $profile = ProjectProfile::create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Contoh',
            'primary_whatsapp' => '+60 12-345 6789',
            'primary_email' => 'hubungi@contoh.demo.invalid',
            'primary_phone' => null,
            'business_address' => 'Alamat contoh, Kuala Lumpur',
        ]);

        $project->load('profile');
        $this->assertTrue($profile->is($project->profile));

        $json = ProjectProfileData::toRendererProfileJson($project);
        $this->assertSame('Kedai Contoh', $json['business_name']);
        $this->assertSame('+60 12-345 6789', $json['primary_whatsapp']);
        $this->assertSame('hubungi@contoh.demo.invalid', $json['primary_email']);
    }

    public function test_duplicate_project_profile_is_rejected(): void
    {
        $businessId = 'proj-dup-profile';
        $this->authenticateForProject($businessId);
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();

        ProjectProfile::create(['project_id' => $project->id]);

        $this->expectException(QueryException::class);
        ProjectProfile::create(['project_id' => $project->id]);
    }

    public function test_missing_optional_contact_fields_map_to_null_for_renderer(): void
    {
        $businessId = 'proj-missing-wa';
        $this->authenticateForProject($businessId);
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();
        ProjectProfile::create([
            'project_id' => $project->id,
            'primary_email' => 'a@contoh.demo.invalid',
        ]);

        $json = ProjectProfileData::toRendererProfileJson($project->fresh('profile'));
        $this->assertNull($json['primary_whatsapp']);
        $this->assertNull($json['primary_phone']);
        $this->assertSame('a@contoh.demo.invalid', $json['primary_email']);
    }

    public function test_validation_rejects_invalid_email_before_persist(): void
    {
        $errors = ProjectProfileRules::validate(
            ProjectProfileRules::normalize(['primary_email' => 'invalid']),
        );
        $this->assertNotEmpty($errors);
    }

    public function test_profile_belongs_to_correct_project_only(): void
    {
        $this->authenticateForProject('proj-a');
        $this->authenticateForProject('proj-b');
        $projectA = Project::query()->where('project_id', 'proj-a')->firstOrFail();
        $projectB = Project::query()->where('project_id', 'proj-b')->firstOrFail();

        $profileA = ProjectProfile::create([
            'project_id' => $projectA->id,
            'business_name' => 'A only',
        ]);

        $this->assertSame('A only', ProjectProfileData::forBusinessProjectId('proj-a')?->business_name);
        $this->assertNull(ProjectProfileData::forBusinessProjectId('proj-b'));
        $this->assertTrue($profileA->project->is($projectA));
        $this->assertFalse($profileA->project->is($projectB));
    }

    public function test_project_creation_still_works_without_profile(): void
    {
        $user = $this->authenticateForProject('proj-create-ok-'.Str::lower(Str::random(6)));
        $this->assertNotNull($user);
        $this->assertSame(1, Project::query()->count());
        $this->assertSame(0, ProjectProfile::query()->count());
    }
}