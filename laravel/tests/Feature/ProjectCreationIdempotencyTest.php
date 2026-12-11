<?php

namespace Tests\Feature;

use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProjectCreationIdempotencyTest extends TestCase
{
    use RefreshDatabase;

    private function createReadyUser(): void
    {
        $user = \App\Models\User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();
    }

    public function test_duplicate_creation_request_id_returns_same_project_without_second_row(): void
    {
        $this->createReadyUser();
        $key = 'wpc-'.(string) Str::uuid();

        $first = $this->postJson('/api/projects', [
            'display_name' => 'Nama asal',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => $key,
        ])->assertCreated();

        $second = $this->postJson('/api/projects', [
            'display_name' => 'Nama lain',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => $key,
        ])->assertOk();

        $this->assertSame($first->json('project_id'), $second->json('project_id'));
        $this->assertSame('Nama asal', $second->json('display_name'));
        $this->assertSame(1, Project::query()->count());
    }

    public function test_distinct_creation_request_ids_create_distinct_projects(): void
    {
        $this->createReadyUser();
        $keyA = 'wpc-'.(string) Str::uuid();
        $keyB = 'wpc-'.(string) Str::uuid();

        $projectA = $this->postJson('/api/projects', [
            'display_name' => 'A',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => $keyA,
        ])->assertCreated()->json('project_id');

        $projectB = $this->postJson('/api/projects', [
            'display_name' => 'B',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => $keyB,
        ])->assertCreated()->json('project_id');

        $this->assertNotSame($projectA, $projectB);
        $this->assertSame(2, Project::query()->count());
    }

    public function test_project_create_without_creation_request_id_remains_supported(): void
    {
        $this->createReadyUser();

        $this->postJson('/api/projects', [
            'display_name' => 'Legacy',
            'selected_template_id' => 'minimal-clean',
        ])->assertCreated();

        $this->assertSame(1, Project::query()->count());
        $this->assertNull(Project::query()->first()->creation_request_id);
    }

    public function test_idempotent_replay_returns_existing_project_before_template_validation(): void
    {
        $this->createReadyUser();
        $key = 'wpc-'.(string) Str::uuid();

        $first = $this->postJson('/api/projects', [
            'display_name' => 'Projek asal',
            'selected_template_id' => 'minimal-clean',
            'creation_request_id' => $key,
        ])->assertCreated();

        $projectId = $first->json('project_id');
        $this->assertSame('minimal-clean', $first->json('selected_template_id'));

        $replay = $this->postJson('/api/projects', [
            'display_name' => 'Nama baharu',
            'selected_template_id' => 'not-a-template',
            'creation_request_id' => $key,
        ])->assertOk();

        $this->assertSame($projectId, $replay->json('project_id'));
        $this->assertSame('minimal-clean', $replay->json('selected_template_id'));
        $this->assertSame('Projek asal', $replay->json('display_name'));
        $this->assertSame(1, Project::query()->count());
    }
}