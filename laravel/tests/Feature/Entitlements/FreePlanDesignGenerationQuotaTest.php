<?php

namespace Tests\Feature\Entitlements;

use App\Models\Generation;
use App\Models\Project;
use App\Support\DesignAgent\DesignInvokeStub;
use App\Support\DesignAgent\InvokeClassification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Str;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\TestCase;

class FreePlanDesignGenerationQuotaTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use RefreshDatabase;

    public function test_free_plan_allows_first_generation_then_rejects_second_for_same_tenant(): void
    {
        $this->bindAcceptingStub();

        $this->authenticateForProject('project-free-a');
        $tenantId = Project::query()->where('project_id', 'project-free-a')->value('tenant_id');
        $this->assertNotNull($tenantId);

        $this->createProjectForTenant($tenantId, 'project-free-b');

        $this->postJson('/api/ai/design-generations', $this->payload('project-free-a', 'req-free-1'))
            ->assertStatus(202);

        $this->assertSame(1, Generation::query()->count());

        $second = $this->postJson('/api/ai/design-generations', $this->payload('project-free-b', 'req-free-2'));
        $second->assertStatus(422)
            ->assertJsonPath('error_code', 'invalid_payload');
        $quotaMessage = (string) ($second->json('errors')['quota.generation'] ?? '');
        $this->assertStringContainsString('Kuota penjanaan reka bentuk pelan percuma', $quotaMessage);

        $this->assertSame(1, Generation::query()->count());
    }

    public function test_grow_plan_is_not_subject_to_free_generation_quota(): void
    {
        $this->bindAcceptingStub();

        $this->authenticateGrowProject('project-grow-a');
        $tenantId = Project::query()->where('project_id', 'project-grow-a')->value('tenant_id');
        $this->assertNotNull($tenantId);

        $this->createProjectForTenant($tenantId, 'project-grow-b');

        $this->postJson('/api/ai/design-generations', $this->payload('project-grow-a', 'req-grow-1', ['package' => 'grow']))
            ->assertStatus(202);
        $this->postJson('/api/ai/design-generations', $this->payload('project-grow-b', 'req-grow-2', ['package' => 'grow']))
            ->assertStatus(202);

        $this->assertSame(2, Generation::query()->count());
    }

    public function test_free_plan_page_count_respects_od3_config_max(): void
    {
        Config::set('free-plan-entitlements.page_count.max', 2);

        $this->bindAcceptingStub();
        $this->authenticateForProject('project-page-cap');

        $this->postJson('/api/ai/design-generations', $this->payload('project-page-cap', 'req-page-3', ['page_count' => 3]))
            ->assertStatus(422)
            ->assertJsonPath('errors.page_count', 'page_count must be between 1 and 2 for the free plan.');

        $this->assertSame(0, Generation::query()->count());
    }

    private function bindAcceptingStub(): void
    {
        $this->app->bind(DesignInvokeStub::class, fn () => new class implements DesignInvokeStub
        {
            public function classify(array $payload): InvokeClassification
            {
                return InvokeClassification::accepted202('job-'.$payload['request_id']);
            }
        });
    }

    private function createProjectForTenant(string $tenantId, string $projectId): void
    {
        $ownerProject = Project::query()->where('tenant_id', $tenantId)->firstOrFail();

        Project::create([
            'tenant_id' => $tenantId,
            'project_id' => $projectId,
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Second project',
            'selected_template_id' => self::DEFAULT_MAIN_TEMPLATE,
            'created_by_user_id' => $ownerProject->created_by_user_id,
        ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(string $projectId, string $requestId, array $overrides = []): array
    {
        return array_merge([
            'project_id' => $projectId,
            'request_id' => $requestId,
            'page_count' => 1,
            'package' => 'free',
            'design_mode' => 'from_scratch',
            'language' => 'ms',
            'business' => [
                'name' => 'Kedai Contoh',
                'category' => 'retail',
                'description' => 'Ujian kuota free plan.',
            ],
        ], $overrides);
    }
}