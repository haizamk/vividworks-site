<?php

namespace Tests\Unit;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use App\Models\GenerationContext;
use App\Models\GenerationOutbox;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use App\Support\SiteSpec\GenerationSemanticTemplateScope;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GenerationSemanticTemplateScopeTest extends TestCase
{
    use RefreshDatabase;

    public function test_prefers_invoke_list_when_provided(): void
    {
        $generation = $this->seedGenerationRow();
        $stored = GenerationContext::query()->where('generation_id', $generation->id)->firstOrFail();

        $result = GenerationSemanticTemplateScope::activeTemplatesForValidation(
            $generation,
            $stored,
            ['minimal-clean', 'food-restaurant'],
        );

        $this->assertSame(['minimal-clean', 'food-restaurant'], $result);
    }

    public function test_loads_surface2_list_from_outbox_when_context_is_surface3_narrow(): void
    {
        $generation = $this->seedGenerationRow();
        $attempt = GenerationAttempt::query()->create([
            'id' => 'a1000000-0000-4000-8000-000000000001',
            'generation_id' => $generation->id,
            'job_id' => null,
            'attempt_number' => 1,
            'status' => 'completed',
            'invoke_correlation_key' => null,
        ]);
        $generation->current_attempt_id = $attempt->id;
        $generation->save();

        GenerationOutbox::query()->create([
            'id' => 'o1000000-0000-4000-8000-000000000001',
            'attempt_id' => $attempt->id,
            'state' => 'dead',
            'body' => [
                'active_templates' => ActiveTemplateCatalogue::ids(),
            ],
        ]);

        GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->update(['active_templates' => ['minimal-clean']]);

        $stored = GenerationContext::query()->where('generation_id', $generation->id)->firstOrFail();
        $result = GenerationSemanticTemplateScope::activeTemplatesForValidation($generation->fresh(), $stored);

        $this->assertSame(ActiveTemplateCatalogue::ids(), $result);
    }

    private function seedGenerationRow(): Generation
    {
        $generation = Generation::query()->create([
            'id' => 'g1000000-0000-4000-8000-000000000001',
            'project_id' => 'proj-scope',
            'request_id' => 'req-scope',
            'status' => 'completed',
        ]);

        GenerationContext::query()->create([
            'generation_id' => $generation->id,
            'project_id' => 'proj-scope',
            'request_id' => 'req-scope',
            'page_count' => 1,
            'active_templates' => ['minimal-clean'],
            'media_allowlist' => [],
        ]);

        return $generation;
    }
}