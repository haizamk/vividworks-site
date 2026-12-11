<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationContext;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\LoadsGoldenSiteSpec;
use Tests\TestCase;

class SitePublicationHostTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use LoadsGoldenSiteSpec;
    use RefreshDatabase;

    private const PARENT = 'sites-staging.test';

    protected function setUp(): void
    {
        parent::setUp();
        $cli = $this->rendererCliPath();
        if (! is_file($cli)) {
            $this->markTestSkipped('Renderer CLI not built at '.$cli);
        }
        Config::set('sitespec-renderer.cli_path', $cli);
        Config::set('site-publishing.parent_host', self::PARENT);
        Storage::fake('local');
    }

    public function test_publish_with_slug_serves_homepage_on_subdomain_host(): void
    {
        $businessId = 'proj_host_subdomain';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);
        $slug = 'kedai-demo';

        $publish = $this->postJson("/api/generations/{$generation->id}/publish", ['slug' => $slug])
            ->assertCreated()
            ->assertJsonPath('publication.slug', $slug)
            ->assertJsonPath('urls.site_url', 'https://'.$slug.'.'.self::PARENT.'/');

        $releaseId = $publish->json('release_id');
        $this->assertDatabaseHas('site_publications', [
            'slug' => $slug,
            'parent_host' => self::PARENT,
            'active_release_id' => $releaseId,
        ]);

        $this->get("/api/site-releases/{$releaseId}/pages/index.html")->assertOk();
    }

    public function test_owner_can_repoint_publication_to_new_release_via_api(): void
    {
        $businessId = 'proj_host_repoint';
        $user = $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $first = $this->postJson("/api/generations/{$generation->id}/publish", ['slug' => 'kedai-satu'])
            ->assertCreated();
        $secondReleaseId = $this->postJson("/api/generations/{$generation->id}/publish")->assertCreated()->json('release_id');

        Sanctum::actingAs($user);
        $this->putJson("/api/projects/{$businessId}/publication", [
            'slug' => 'kedai-satu',
            'release_id' => $secondReleaseId,
        ])->assertOk()->assertJsonPath('active_release_id', $secondReleaseId);

        $this->assertSame(2, SiteRelease::query()->count());
        $this->assertSame(1, SitePublication::query()->count());
        $this->assertNotSame($first->json('release_id'), $secondReleaseId);
    }

    private function seedRenderableGeneration(string $businessProjectId): Generation
    {
        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'host-req-'.Str::lower(Str::random(6)),
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        $project = Project::query()->where('project_id', $businessProjectId)->firstOrFail();
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Host',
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