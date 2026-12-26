<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use App\Models\GenerationContext;
use App\Models\GenerationOutbox;
use App\Support\DesignAgent\DesignAgentSyncPayloadHasher;
use App\Support\DesignAgent\DesignAgentSyncSuccess;
use App\Support\DesignAgent\InvokeClassification;
use App\Support\DesignSyncInvokeApplier;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use stdClass;
use Tests\TestCase;

class DesignSyncInvokeApplierTest extends TestCase
{
    use RefreshDatabase;

    public function test_reapplying_the_same_sync_success_to_a_completed_attempt_is_idempotent(): void
    {
        [$generation, $attempt, $outbox, $success] = $this->seedPendingGeneration();

        $applier = $this->app->make(DesignSyncInvokeApplier::class);
        $hash = DesignAgentSyncPayloadHasher::hash($success);

        $first = $applier->apply($generation, $attempt, $outbox, $success, $hash);
        $this->assertNotNull($first);
        $this->assertTrue($first->body['applied']);
        $this->assertSame(InvokeClassification::SYNC_COMPLETED, $first->body['delivery_classification']);

        $second = $applier->apply($generation->fresh(), $attempt->fresh(), $outbox->fresh(), $success, $hash);
        $this->assertNotNull($second);
        $this->assertTrue($second->body['applied']);
        $this->assertSame('completed', $second->body['status']);
        $this->assertSame(1, GenerationAttempt::query()->where('generation_id', $generation->id)->count());
        $this->assertSame($hash, $attempt->fresh()->callback_payload_hash);
    }

    /**
     * @return array{0: Generation, 1: GenerationAttempt, 2: GenerationOutbox, 3: DesignAgentSyncSuccess}
     */
    private function seedPendingGeneration(): array
    {
        $generation = Generation::query()->create([
            'id' => '6f1c2a40-7b7e-4d1a-9c2e-0a1b2c3d4e5f',
            'project_id' => 'project-applier',
            'request_id' => 'request-applier',
            'status' => 'pending_invoke',
            'current_attempt_id' => null,
        ]);

        $attempt = GenerationAttempt::query()->create([
            'id' => 'a1b2c3d4-e5f6-4789-a012-3456789abcde',
            'generation_id' => $generation->id,
            'job_id' => null,
            'attempt_number' => 1,
            'status' => 'pending_invoke',
            'invoke_correlation_key' => null,
        ]);

        $generation->current_attempt_id = $attempt->id;
        $generation->save();

        $outbox = GenerationOutbox::query()->create([
            'id' => 'c1b2c3d4-e5f6-4789-a012-3456789abcde',
            'attempt_id' => $attempt->id,
            'state' => 'pending',
            'body' => [
                'project_id' => 'project-applier',
                'request_id' => 'request-applier',
                'package' => 'free',
                'page_count' => 1,
            ],
        ]);

        GenerationContext::query()->create([
            'generation_id' => $generation->id,
            'project_id' => 'project-applier',
            'request_id' => 'request-applier',
            'page_count' => 1,
            'active_templates' => ActiveTemplateCatalogue::ids(),
            'media_allowlist' => [],
        ]);

        $success = new DesignAgentSyncSuccess(
            'project-applier',
            'request-applier',
            'free',
            $this->sitespec(),
            [],
            (object) ['prompt_version' => 'v1.1.0'],
        );

        return [$generation, $attempt, $outbox, $success];
    }

    private function sitespec(): stdClass
    {
        return json_decode(json_encode([
            'schema_version' => '1.1',
            'site' => ['name' => 'Kedai', 'language' => 'ms', 'category' => 'retail'],
            'design' => [
                'recommended_template_id' => 'minimal-clean',
                'selected_template_id' => 'minimal-clean',
                'selection_source' => 'ai',
                'theme_source' => 'ai',
                'theme' => ['primary_color' => '#112233', 'font_token' => 'sans-modern'],
            ],
            'pages' => [[
                'title' => 'Utama',
                'slug' => 'home',
                'sections' => [['id' => 'hero-1', 'type' => 'hero', 'heading' => 'Hi']],
            ]],
        ], JSON_THROW_ON_ERROR), false, 512, JSON_THROW_ON_ERROR);
    }
}