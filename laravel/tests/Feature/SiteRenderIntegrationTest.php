<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use App\Models\GenerationContext;
use App\Models\GenerationOutbox;
use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use App\Support\SiteRender\RendererRunner;
use App\Support\SiteRender\SiteRenderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\Concerns\LoadsGoldenSiteSpec;
use Tests\TestCase;

class SiteRenderIntegrationTest extends TestCase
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

    private function rendererCliPath(): string
    {
        $configured = config('sitespec-renderer.cli_path');
        if (is_string($configured) && is_file($configured)) {
            return $configured;
        }

        $repo = dirname(__DIR__, 3).'/packages/sitespec-renderer/dist/cli.js';

        return $repo;
    }

    private function seedGeneration(
        string $businessProjectId,
        ?array $sitespec,
        string $requestSuffix = 'a',
        bool $authenticate = true,
    ): Generation {
        if ($authenticate) {
            $this->authenticateForProject($businessProjectId);
        }

        $generation = Generation::create([
            'id' => (string) Str::uuid(),
            'project_id' => $businessProjectId,
            'request_id' => 'render-req-'.$requestSuffix,
            'status' => 'completed',
            'sitespec' => $sitespec,
            'accepted_at' => now(),
            'completed_at' => now(),
        ]);

        if (is_array($sitespec)) {
            GenerationContext::query()->create([
                'generation_id' => $generation->id,
                'project_id' => $generation->project_id,
                'request_id' => $generation->request_id,
                'page_count' => count($sitespec['pages'] ?? []),
                'active_templates' => ActiveTemplateCatalogue::ids(),
                'media_allowlist' => [],
            ]);
        }

        return $generation;
    }

    public function test_render_with_complete_profile_produces_manifest_and_static_files(): void
    {
        $businessId = 'proj-render-full';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec());
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();
        ProjectProfile::create([
            'project_id' => $project->id,
            'business_name' => 'Nama Perniagaan',
            'primary_email' => 'hello@contoh.demo.invalid',
            'primary_whatsapp' => '+60 12 345 6789',
        ]);

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertSame(0, $exit);

        $relative = 'renders/'.$businessId.'/'.$generation->id;
        Storage::disk('local')->assertExists($relative.'/manifest.json');
        Storage::disk('local')->assertExists($relative.'/pages/index.html');
        $manifest = json_decode((string) Storage::disk('local')->get($relative.'/manifest.json'), true);
        $this->assertSame($businessId, $manifest['project_id'] ?? null);
        $this->assertNotEmpty($manifest['output_sha256'] ?? null);

        $cssFile = collect($manifest['files'] ?? [])
            ->pluck('path')
            ->first(static fn ($p): bool => is_string($p) && preg_match('/^assets\/site\.[a-f0-9]{12}\.css$/', $p) === 1);
        $this->assertNotNull($cssFile, 'Expected fingerprinted CSS file in manifest.');
        Storage::disk('local')->assertExists($relative.'/'.$cssFile);
        $html = Storage::disk('local')->get($relative.'/pages/index.html');
        $this->assertNotSame('', trim((string) $html));
        $this->assertStringContainsString('../'.$cssFile, (string) $html);
        $css = Storage::disk('local')->get($relative.'/'.$cssFile);
        $this->assertNotSame('', trim((string) $css));
    }

    public function test_render_without_profile_row_succeeds_with_null_contacts(): void
    {
        $businessId = 'proj-render-noprofile';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec(), 'np');

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertSame(0, $exit);

        $relative = 'renders/'.$businessId.'/'.$generation->id;
        Storage::disk('local')->assertExists($relative.'/manifest.json');
        $html = (string) Storage::disk('local')->get($relative.'/pages/index.html');
        $this->assertStringContainsString('belum dikonfigurasi', $html);
    }

    public function test_partial_profile_renders_email_only(): void
    {
        $businessId = 'proj-render-partial';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec(), 'pt');
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();
        ProjectProfile::create([
            'project_id' => $project->id,
            'primary_email' => 'partial@contoh.demo.invalid',
        ]);

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertSame(0, $exit);

        $html = (string) Storage::disk('local')->get('renders/'.$businessId.'/'.$generation->id.'/pages/index.html');
        $this->assertStringContainsString('mailto:partial%40contoh.demo.invalid', $html);
    }

    public function test_explicit_generation_id_when_multiple_exist(): void
    {
        $businessId = 'proj-render-multi';
        $spec = $this->goldenMinimalSiteSpec();
        $this->authenticateForProject($businessId);
        $first = $this->seedGeneration($businessId, $spec, '1', authenticate: false);
        $second = $this->seedGeneration($businessId, $spec, '2', authenticate: false);

        Artisan::call('sitespec:render', ['generation_id' => $second->id]);
        Storage::disk('local')->assertExists('renders/'.$businessId.'/'.$second->id.'/manifest.json');
        Storage::disk('local')->assertMissing('renders/'.$businessId.'/'.$first->id.'/manifest.json');
    }

    public function test_missing_project_returns_failure(): void
    {
        $generation = Generation::create([
            'id' => (string) Str::uuid(),
            'project_id' => 'orphan-project-id',
            'request_id' => 'orphan-req',
            'status' => 'completed',
            'sitespec' => $this->goldenMinimalSiteSpec(),
        ]);

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertNotSame(0, $exit);
    }

    public function test_missing_sitespec_returns_failure(): void
    {
        $generation = $this->seedGeneration('proj-no-spec', null, 'ns');
        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertNotSame(0, $exit);
    }

    public function test_business_project_id_in_manifest_not_internal_uuid(): void
    {
        $businessId = 'proj-render-bizid';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec(), 'biz');
        $project = Project::query()->where('project_id', $businessId)->firstOrFail();

        Artisan::call('sitespec:render', ['generation_id' => $generation->id]);

        $manifest = json_decode(
            (string) Storage::disk('local')->get('renders/'.$businessId.'/'.$generation->id.'/manifest.json'),
            true,
        );
        $this->assertSame($businessId, $manifest['project_id']);
        $this->assertNotSame($project->id, $manifest['project_id']);
    }

    public function test_renderer_non_zero_exit_is_handled(): void
    {
        $runner = new class extends RendererRunner
        {
            public function run(\App\Support\SiteRender\RendererPreparedInput $input): \App\Support\SiteRender\RenderResult
            {
                $process = new Process(['false']);
                $process->run();

                return \App\Support\SiteRender\RenderResult::failure(
                    'Renderer process failed.',
                    exitCode: (int) ($process->getExitCode() ?? 1),
                    stderr: $process->getErrorOutput(),
                );
            }
        };

        $this->app->instance(RendererRunner::class, $runner);

        $generation = $this->seedGeneration('proj-fail-exit', $this->goldenMinimalSiteSpec(), 'fe');
        $result = $this->app->make(SiteRenderService::class)->renderGeneration($generation->id);
        $this->assertFalse($result->success);
    }

    public function test_renderer_timeout_is_handled(): void
    {
        Config::set('sitespec-renderer.timeout_seconds', 1);

        $runner = new class extends RendererRunner
        {
            public function run(\App\Support\SiteRender\RendererPreparedInput $input): \App\Support\SiteRender\RenderResult
            {
                $process = new Process(['sleep', '5']);
                $process->setTimeout(1);

                try {
                    $process->run();
                } catch (\Symfony\Component\Process\Exception\ProcessTimedOutException) {
                    return \App\Support\SiteRender\RenderResult::failure(
                        'Renderer timed out after 1 seconds.',
                        exitCode: 124,
                        timedOut: true,
                        outputDirectory: $input->outputDirectory,
                    );
                }

                return \App\Support\SiteRender\RenderResult::failure('Expected timeout.');
            }
        };

        $this->app->instance(RendererRunner::class, $runner);

        $generation = $this->seedGeneration('proj-timeout', $this->goldenMinimalSiteSpec(), 'to');
        $result = $this->app->make(SiteRenderService::class)->renderGeneration($generation->id);
        $this->assertTrue($result->timedOut);
        $this->assertFalse($result->success);
    }

    public function test_unknown_generation_id_fails(): void
    {
        $exit = Artisan::call('sitespec:render', ['generation_id' => (string) Str::uuid()]);
        $this->assertNotSame(0, $exit);
    }

    public function test_render_uses_outbox_active_templates_when_stored_context_is_surface3_narrow(): void
    {
        $businessId = 'proj-render-outbox-scope';
        $spec = $this->goldenMinimalSiteSpec();
        $spec['design']['recommended_template_id'] = 'food-restaurant';
        $spec['design']['selected_template_id'] = 'food-restaurant';

        $generation = $this->seedGeneration($businessId, $spec, 'outbox');
        GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->update(['active_templates' => ['minimal-clean']]);

        $attempt = GenerationAttempt::query()->create([
            'id' => (string) Str::uuid(),
            'generation_id' => $generation->id,
            'job_id' => null,
            'attempt_number' => 1,
            'status' => 'completed',
            'invoke_correlation_key' => null,
        ]);
        $generation->current_attempt_id = $attempt->id;
        $generation->save();

        GenerationOutbox::query()->create([
            'id' => (string) Str::uuid(),
            'attempt_id' => $attempt->id,
            'state' => 'dead',
            'body' => [
                'active_templates' => ActiveTemplateCatalogue::ids(),
            ],
        ]);

        $project = Project::query()->where('project_id', $businessId)->firstOrFail();
        ProjectProfile::create([
            'project_id' => $project->id,
            'business_name' => 'Kedai',
            'primary_email' => 'hello@contoh.demo.invalid',
            'primary_whatsapp' => '+60 12 345 6789',
        ]);

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertSame(0, $exit);
    }

    public function test_semantically_invalid_sitespec_fails_before_renderer_runs(): void
    {
        $businessId = 'proj-render-semantic';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec(), 'sem');
        GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->update(['page_count' => 2]);

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertNotSame(0, $exit);
        Storage::disk('local')->assertMissing('renders/'.$businessId.'/'.$generation->id.'/manifest.json');
    }

    public function test_missing_generation_context_fails_before_renderer_runs(): void
    {
        $businessId = 'proj-render-no-ctx';
        $generation = $this->seedGeneration($businessId, $this->goldenMinimalSiteSpec(), 'ctx');
        GenerationContext::query()->where('generation_id', $generation->id)->delete();

        $exit = Artisan::call('sitespec:render', ['generation_id' => $generation->id]);
        $this->assertNotSame(0, $exit);
        Storage::disk('local')->assertMissing('renders/'.$businessId.'/'.$generation->id.'/manifest.json');
    }
}