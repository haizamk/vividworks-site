<?php

namespace Tests\Feature\Auth;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\TestCase;

class I3DesignGenerationAuthTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use RefreshDatabase;

    public function test_anonymous_invoke_returns_unauthorized(): void
    {
        $this->postJson('/api/ai/design-generations', $this->minimalPayload('orphan', 'req-anon'))
            ->assertUnauthorized();
    }

    public function test_unverified_user_cannot_invoke(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/ai/design-generations', $this->minimalPayload('orphan', 'req-unv'))
            ->assertForbidden();
    }

    public function test_verified_user_without_onboarding_cannot_invoke(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/ai/design-generations', $this->minimalPayload('orphan', 'req-no-onboard'))
            ->assertForbidden()
            ->assertJsonPath('message', 'Onboarding diperlukan. Panggil POST /api/onboarding.');
    }

    public function test_user_cannot_invoke_with_orphan_project_id(): void
    {
        $this->authenticateForProject('owned-project');

        $this->postJson('/api/ai/design-generations', $this->minimalPayload('orphan-not-in-db', 'req-orphan'))
            ->assertForbidden()
            ->assertJsonPath('error_code', 'project_forbidden');
    }

    public function test_user_cannot_invoke_with_another_tenants_project_id(): void
    {
        $this->authenticateForProject('project-a');
        $otherUser = User::factory()->create();
        $tenant = \App\Models\Tenant::create([
            'slug' => 'other-'.Str::lower(Str::random(6)),
            'name' => 'Other',
            'status' => 'active',
        ]);
        \App\Models\TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $otherUser->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'project-b',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'B',
            'created_by_user_id' => $otherUser->id,
        ]);

        $this->postJson('/api/ai/design-generations', $this->minimalPayload('project-b', 'req-cross'))
            ->assertForbidden()
            ->assertJsonPath('error_code', 'project_forbidden');
    }

    /**
     * @return array<string, mixed>
     */
    private function minimalPayload(string $projectId, string $requestId): array
    {
        return [
            'project_id' => $projectId,
            'request_id' => $requestId,
            'page_count' => 1,
            'package' => 'free',
            'design_mode' => 'from_scratch',
            'language' => 'ms',
            'business' => [
                'name' => 'Kedai',
                'category' => 'retail',
                'description' => 'Ujian I3.',
            ],
        ];
    }
}