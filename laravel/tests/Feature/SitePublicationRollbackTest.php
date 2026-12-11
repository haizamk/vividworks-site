<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationContext;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Models\SitePublication;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\LoadsGoldenSiteSpec;
use Tests\TestCase;

class SitePublicationRollbackTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use LoadsGoldenSiteSpec;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $cli = $this->rendererCliPath();
        if (! is_file($cli)) {
            $this->markTestSkipped('Renderer CLI not built at '.$cli);
        }
        Config::set('sitespec-renderer.cli_path', $cli);
        Config::set('site-publishing.parent_host', 'sites-staging.test');
        Storage::fake('local');
    }

    public function test_owner_can_list_releases_and_rollback_active_pointer(): void
    {
        $businessId = 'proj_rollback_one';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $first = $this->postJson("/api/generations/{$generation->id}/publish", ['slug' => 'kedai-v1'])
            ->assertCreated();
        $firstId = $first->json('release_id');

        $secondId = $this->postJson("/api/generations/{$generation->id}/publish", ['slug' => 'kedai-v1'])
            ->assertCreated()
            ->json('release_id');

        $this->getJson("/api/projects/{$businessId}/releases")
            ->assertOk()
            ->assertJsonPath('active_release_id', $secondId)
            ->assertJsonCount(2, 'releases');

        $rollback = $this->postJson("/api/projects/{$businessId}/publication/rollback", [
            'release_id' => $firstId,
        ])->assertOk()
            ->assertJsonPath('active_release_id', $firstId)
            ->assertJsonPath('previous_active_release_id', $secondId);

        $this->getJson("/api/projects/{$businessId}/publication")
            ->assertOk()
            ->assertJsonPath('active_release_id', $firstId)
            ->assertJsonPath('release_count', 2);

        $this->assertSame(1, SitePublication::query()->count());
        $this->assertNotSame($firstId, $rollback->json('previous_active_release_id'));
    }

    public function test_rollback_requires_existing_publication(): void
    {
        $businessId = 'proj_rollback_no_pub';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);
        $releaseId = $this->postJson("/api/generations/{$generation->id}/publish")->assertCreated()->json('release_id');

        $this->postJson("/api/projects/{$businessId}/publication/rollback", [
            'release_id' => $releaseId,
        ])->assertStatus(422);
    }

    public function test_owner_can_unpublish_without_deleting_releases(): void
    {
        $businessId = 'proj_unpublish';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $this->postJson("/api/generations/{$generation->id}/publish", ['slug' => 'kedai-off'])
            ->assertCreated();

        $this->postJson("/api/projects/{$businessId}/publication/unpublish")
            ->assertOk()
            ->assertJsonPath('published', false);

        $this->getJson("/api/projects/{$businessId}/publication")
            ->assertOk()
            ->assertJsonPath('published', false)
            ->assertJsonPath('active_release_id', null);

        $this->getJson("/api/projects/{$businessId}/releases")
            ->assertOk()
            ->assertJsonCount(1, 'releases');
    }

    private function seedRenderableGeneration(string $businessProjectId): Generation
    {
        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'rb-req-'.Str::lower(Str::random(6)),
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        $project = Project::query()->where('project_id', $businessProjectId)->firstOrFail();
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Rollback',
            'primary_email' => 'hello@contoh.demo.invalid',
            'primary_whatsapp' => '+60 12 345 6789',
        ]);

        GenerationContext::query()->create([
            'generation_id' => $generation->id,
            'project_id' => $businessProjectId,
            'request_id' => $generation->request_id,
            'page_count' => 1,
            'active_templates' => ActiveTemplateCatalogue::ids(),
            'media_allowlist' => [],
        ]);

        return $generation;
    }

    private function rendererCliPath(): string
    {
        $configured = config('sitespec-renderer.cli_path');
        if (is_string($configured) && is_file($configured)) {
            return $configured;
        }

        return dirname(__DIR__, 3).'/packages/sitespec-renderer/dist/cli.js';
    }
}