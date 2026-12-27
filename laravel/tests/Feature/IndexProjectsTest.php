<?php

namespace Tests\Feature;

use App\Models\Generation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class IndexProjectsTest extends TestCase
{
    use RefreshDatabase;

    public function test_index_returns_tenant_projects_newest_first(): void
    {
        $user = $this->onboardedUser();
        Sanctum::actingAs($user);

        $first = $this->postJson('/api/projects', [
            'display_name' => 'First',
            'selected_template_id' => 'nova-business',
        ])->assertCreated()->json('project_id');

        $second = $this->postJson('/api/projects', [
            'display_name' => 'Second',
            'selected_template_id' => 'sajian-signature',
        ])->assertCreated()->json('project_id');

        Generation::query()->create([
            'id' => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            'project_id' => $first,
            'request_id' => 'req-index-1',
            'status' => 'completed',
            'current_attempt_id' => null,
            'sitespec' => ['schema_version' => '1.1'],
        ]);

        $response = $this->getJson('/api/projects?per_page=10')
            ->assertOk()
            ->assertJsonPath('meta.total', 2);

        $rows = collect($response->json('data'));
        $this->assertEqualsCanonicalizing([$first, $second], $rows->pluck('project_id')->all());

        $firstRow = $rows->firstWhere('project_id', $first);
        $this->assertIsArray($firstRow);
        $this->assertSame('completed', $firstRow['latest_generation']['status'] ?? null);
        $this->assertTrue($firstRow['latest_generation']['has_sitespec'] ?? false);

        $secondRow = $rows->firstWhere('project_id', $second);
        $this->assertIsArray($secondRow);
        $this->assertSame('Second', $secondRow['display_name']);
        $this->assertNull($secondRow['latest_generation']);
    }

    public function test_index_is_scoped_to_authenticated_tenant(): void
    {
        $owner = $this->onboardedUser();
        Sanctum::actingAs($owner);
        $this->postJson('/api/projects', [
            'display_name' => 'Mine',
            'selected_template_id' => 'nova-business',
        ])->assertCreated();

        $other = $this->onboardedUser();
        Sanctum::actingAs($other);

        $this->getJson('/api/projects')
            ->assertOk()
            ->assertJsonPath('meta.total', 0);
    }

    public function test_index_requires_verified_user(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/projects')->assertForbidden();
    }

    private function onboardedUser(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        return $user;
    }
}