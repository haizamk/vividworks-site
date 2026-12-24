<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationContext;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Models\SiteRelease;
use App\Models\User;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\LoadsGoldenSiteSpec;
use Tests\TestCase;

class SiteReleasePublishTest extends TestCase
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
        Storage::fake('local');
    }

    public function test_owner_publish_creates_immutable_release_with_public_html(): void
    {
        $businessId = 'proj-pub-immutable';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $publish = $this->postJson("/api/generations/{$generation->id}/publish");
        $publish->assertCreated()
            ->assertJsonPath('received', true);

        $releaseId = $publish->json('release_id');
        $this->assertIsString($releaseId);

        $this->assertSame(1, SiteRelease::query()->count());
        $prefix = SiteRelease::query()->firstOrFail()->storage_prefix;
        Storage::disk('local')->assertExists($prefix.'/pages/index.html');

        $html = $this->get("/api/site-releases/{$releaseId}/pages/index.html");
        $html->assertOk();
        $body = $html->streamedContent() !== '' ? $html->streamedContent() : Storage::disk('local')->get($prefix.'/pages/index.html');
        $this->assertStringContainsStringIgnoringCase('html', $body);

        $manifest = SiteRelease::query()->firstOrFail()->manifest;
        $cssFile = collect($manifest['files'] ?? [])
            ->pluck('path')
            ->first(static fn ($p): bool => is_string($p) && preg_match('/^assets\/site\.[a-f0-9]{12}\.css$/', $p) === 1);
        $this->assertNotNull($cssFile, 'Expected fingerprinted CSS file in manifest.');
        $this->assertStringContainsString('../'.$cssFile, $body);

        $css = $this->get("/api/site-releases/{$releaseId}/{$cssFile}");
        $css->assertOk();
        $this->assertSame('public, max-age=31536000, immutable', $css->headers->get('Cache-Control'));
        $this->assertSame('public, max-age=0, must-revalidate', $html->headers->get('Cache-Control'));
    }

    public function test_second_publish_creates_new_release_without_overwriting(): void
    {
        $businessId = 'proj-pub-twice';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $first = $this->postJson("/api/generations/{$generation->id}/publish")->assertCreated();
        $second = $this->postJson("/api/generations/{$generation->id}/publish")->assertCreated();

        $this->assertNotSame($first->json('release_id'), $second->json('release_id'));
        $this->assertSame(2, SiteRelease::query()->count());
    }

    public function test_non_owner_cannot_publish(): void
    {
        $businessId = 'proj-pub-forbidden';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $intruder = $this->onboardedUser();
        Sanctum::actingAs($intruder);

        $this->postJson("/api/generations/{$generation->id}/publish")->assertForbidden();
    }

    private function seedRenderableGeneration(string $businessProjectId): Generation
    {
        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'pub-req-'.Str::lower(Str::random(6)),
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        $project = Project::query()->where('project_id', $businessProjectId)->firstOrFail();
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Publish',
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

    private function onboardedUser(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        return $user;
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