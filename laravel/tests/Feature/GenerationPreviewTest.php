<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationContext;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\LoadsGoldenSiteSpec;
use Tests\TestCase;

class GenerationPreviewTest extends TestCase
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

    public function test_owner_can_render_and_fetch_authenticated_preview_html(): void
    {
        $businessId = 'proj-preview-http';
        $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        $this->postJson("/api/generations/{$generation->id}/render")
            ->assertOk()
            ->assertJsonPath('received', true)
            ->assertJsonPath('preview.entry_path', 'pages/index.html');

        $this->getJson("/api/generations/{$generation->id}/preview")
            ->assertOk()
            ->assertJsonPath('preview.entry_url', "/api/generations/{$generation->id}/preview/pages/index.html");

        $relative = 'renders/'.$businessId.'/'.$generation->id.'/pages/index.html';
        Storage::disk('local')->assertExists($relative);

        $html = $this->get("/api/generations/{$generation->id}/preview/pages/index.html");
        $html->assertOk();
        $html->assertHeader('Content-Type', 'text/html; charset=UTF-8');
        $body = $html->streamedContent() !== '' ? $html->streamedContent() : (string) Storage::disk('local')->get($relative);
        $this->assertStringContainsStringIgnoringCase('html', $body);
    }

    public function test_non_owner_cannot_access_preview_file(): void
    {
        $businessId = 'proj-preview-forbidden';
        $owner = $this->authenticateForProject($businessId);
        $generation = $this->seedRenderableGeneration($businessId);

        Sanctum::actingAs($owner);
        $this->postJson("/api/generations/{$generation->id}/render")->assertOk();

        $intruder = $this->onboardedUser();
        Sanctum::actingAs($intruder);

        $this->get("/api/generations/{$generation->id}/preview/pages/index.html")
            ->assertForbidden();
    }

    public function test_preview_meta_returns_404_before_render(): void
    {
        $businessId = 'proj-preview-missing';
        Sanctum::actingAs($this->authenticateForProject($businessId));
        $generation = $this->seedRenderableGeneration($businessId);

        $this->getJson("/api/generations/{$generation->id}/preview")
            ->assertNotFound()
            ->assertJsonPath('error_code', 'preview_missing');
    }

    public function test_preview_rejects_path_traversal(): void
    {
        $businessId = 'proj-preview-traversal';
        Sanctum::actingAs($this->authenticateForProject($businessId));
        $generation = $this->seedRenderableGeneration($businessId);
        $this->postJson("/api/generations/{$generation->id}/render")->assertOk();

        $this->getJson("/api/generations/{$generation->id}/preview/../manifest.json")
            ->assertStatus(422);
    }

    private function seedRenderableGeneration(string $businessProjectId): Generation
    {
        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'preview-req-'.Str::lower(Str::random(6)),
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        $project = Project::query()->where('project_id', $businessProjectId)->firstOrFail();
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Preview',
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

    private function onboardedUser(): \App\Models\User
    {
        $user = \App\Models\User::factory()->create();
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