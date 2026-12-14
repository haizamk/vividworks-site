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

class GenerationGrapesDraftTest extends TestCase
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

    public function test_owner_can_save_grapes_draft_and_overlay_preview_after_render(): void
    {
        $businessId = 'proj-grapes-draft';
        Sanctum::actingAs($this->authenticateForProject($businessId));
        $generation = $this->seedRenderableGeneration($businessId);

        $this->putJson("/api/generations/{$generation->id}/grapes-draft", [
            'html' => '<section><h1 id="grapes-save-test">Draf Grapes</h1></section>',
            'css' => 'h1 { color: navy; }',
        ])
            ->assertOk()
            ->assertJsonPath('received', true)
            ->assertJsonPath('has_grapes_draft', true)
            ->assertJsonPath('preview_updated', true);

        $this->getJson("/api/generations/{$generation->id}/grapes-draft")
            ->assertOk()
            ->assertJsonPath('html', '<section><h1 id="grapes-save-test">Draf Grapes</h1></section>');

        $relative = 'renders/'.$businessId.'/'.$generation->id.'/pages/index.html';
        Storage::disk('local')->assertExists($relative);
        $body = (string) Storage::disk('local')->get($relative);
        $this->assertStringContainsString('grapes-save-test', $body);
        $this->assertStringContainsString('color: navy', $body);
    }

    public function test_non_owner_cannot_save_grapes_draft(): void
    {
        $businessId = 'proj-grapes-forbidden';
        Sanctum::actingAs($this->authenticateForProject($businessId));
        $generation = $this->seedRenderableGeneration($businessId);

        $intruder = $this->onboardedUser();
        Sanctum::actingAs($intruder);

        $this->putJson("/api/generations/{$generation->id}/grapes-draft", [
            'html' => '<p>x</p>',
        ])->assertForbidden();
    }

    private function seedRenderableGeneration(string $businessProjectId): Generation
    {
        $generation = Generation::query()->create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'grapes-req-'.Str::lower(Str::random(6)),
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        $project = Project::query()->where('project_id', $businessProjectId)->firstOrFail();
        ProjectProfile::query()->create([
            'project_id' => $project->id,
            'business_name' => 'Kedai Grapes',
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