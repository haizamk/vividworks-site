<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use App\Models\User;
use Tests\TestCase;

class ShowProjectGenerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_show_project_returns_latest_generation_summary(): void
    {
        $user = $this->onboardedUser();
        Sanctum::actingAs($user);

        $create = $this->postJson('/api/projects', [
            'display_name' => 'Show API',
            'selected_template_id' => 'nova-business',
        ])->assertCreated();

        $projectId = $create->json('project_id');
        $generationId = (string) Str::uuid();
        $attemptId = (string) Str::uuid();

        Generation::query()->create([
            'id' => $generationId,
            'project_id' => $projectId,
            'request_id' => 'req-show-1',
            'status' => 'invoking',
            'current_attempt_id' => null,
        ]);

        GenerationAttempt::query()->create([
            'id' => $attemptId,
            'generation_id' => $generationId,
            'job_id' => null,
            'attempt_number' => 1,
            'status' => 'ambiguous',
        ]);

        Generation::query()->whereKey($generationId)->update([
            'current_attempt_id' => $attemptId,
        ]);

        $this->getJson("/api/projects/{$projectId}")
            ->assertOk()
            ->assertJsonPath('project_id', $projectId)
            ->assertJsonPath('selected_template_id', 'nova-business')
            ->assertJsonPath('latest_generation.generation_id', $generationId)
            ->assertJsonPath('latest_generation.status', 'invoking')
            ->assertJsonPath('latest_generation.attempt_status', 'ambiguous')
            ->assertJsonPath('latest_generation.has_sitespec', false);
    }

    public function test_show_generation_requires_project_ownership(): void
    {
        $owner = $this->onboardedUser();
        Sanctum::actingAs($owner);

        $projectId = $this->postJson('/api/projects', [
            'display_name' => 'Owned',
            'selected_template_id' => 'nova-business',
        ])->json('project_id');

        $generationId = (string) Str::uuid();
        Generation::query()->create([
            'id' => $generationId,
            'project_id' => $projectId,
            'request_id' => 'req-show-2',
            'status' => 'pending_invoke',
            'current_attempt_id' => null,
        ]);

        $other = $this->onboardedUser();

        $this->getJson("/api/generations/{$generationId}")
            ->assertForbidden();
    }

    public function test_show_generation_returns_status_for_owner(): void
    {
        $user = $this->onboardedUser();
        Sanctum::actingAs($user);

        $projectId = $this->postJson('/api/projects', [
            'display_name' => 'Gen show',
            'selected_template_id' => 'sajian-signature',
        ])->json('project_id');

        $generationId = (string) Str::uuid();
        Generation::query()->create([
            'id' => $generationId,
            'project_id' => $projectId,
            'request_id' => 'req-show-3',
            'status' => 'completed',
            'current_attempt_id' => null,
            'sitespec' => ['schema_version' => '1.1'],
        ]);

        $this->getJson("/api/generations/{$generationId}")
            ->assertOk()
            ->assertJsonPath('status', 'completed')
            ->assertJsonPath('has_sitespec', true);
    }

    private function onboardedUser(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        return $user;
    }
}