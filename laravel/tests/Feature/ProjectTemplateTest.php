<?php

namespace Tests\Feature;

use App\Models\GenerationContext;
use App\Models\Project;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Support\DesignAgent\DesignInvokeStub;
use App\Support\DesignAgent\InvokeClassification;
use App\Support\SiteSpec\ActiveTemplateCatalogue;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\AuthenticatesProjectOwner;
use Tests\TestCase;

class ProjectTemplateTest extends TestCase
{
    use AuthenticatesProjectOwner;
    use RefreshDatabase;

    public function test_project_create_requires_valid_template_for_starter(): void
    {
        $user = $this->onboardedUser();

        $this->postJson('/api/projects', ['display_name' => 'X'])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['selected_template_id']);

        $this->postJson('/api/projects', [
            'display_name' => 'X',
            'selected_template_id' => 'not-a-template',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['selected_template_id']);

        // Hidden legacy_preserved templates must NEVER be selectable for new projects (Stage B)
        $this->postJson('/api/projects', [
            'display_name' => 'X',
            'selected_template_id' => 'food-restaurant',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['selected_template_id']);

        // Approved flagships #1-#4 are selectable (Wave 1 & Stage B templates tested in separate methods for throttle:12,1)
        foreach ([
            'sajian-signature',
            'retail-avenue',
            'maison-elegance',
            'prestige-advisory',
        ] as $flagshipId) {
            $this->postJson('/api/projects', [
                'display_name' => 'Flagship '.$flagshipId,
                'selected_template_id' => $flagshipId,
            ])
                ->assertCreated()
                ->assertJsonPath('selected_template_id', $flagshipId);
        }

        $this->postJson('/api/projects', [
            'display_name' => 'OK',
            'selected_template_id' => 'modest-muse',
        ])
            ->assertCreated()
            ->assertJsonPath('selected_template_id', 'modest-muse');
    }

    public function test_project_create_accepts_wave1_active_templates(): void
    {
        $this->onboardedUser();

        foreach (['urban-bistro', 'rasa-artisan', 'urban-mart', 'daily-essentials'] as $templateId) {
            $this->postJson('/api/projects', [
                'display_name' => 'Wave1 '.$templateId,
                'selected_template_id' => $templateId,
            ])
                ->assertCreated()
                ->assertJsonPath('selected_template_id', $templateId);
        }
    }

    public function test_project_create_accepts_stage_b_canonical_templates(): void
    {
        $this->onboardedUser();

        foreach ([
            'vitalcare',
            'wanderlust',
            'autohaus',
            'freshharvest',
            'professional-resume',
            'wedding-life-story',
        ] as $templateId) {
            $this->postJson('/api/projects', [
                'display_name' => 'StageB '.$templateId,
                'selected_template_id' => $templateId,
            ])
                ->assertCreated()
                ->assertJsonPath('selected_template_id', $templateId);
        }
    }

    public function test_design_generation_rejects_missing_main_template(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-null-main', null);

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-null-main', 'req-1'))
            ->assertStatus(422)
            ->assertJsonPath('errors.project', 'Project main template is missing or invalid.');
    }

    public function test_starter_from_scratch_accepted_with_main_only_surface3(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-st', 'minimal-clean');

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-st', 'req-st-fs'))
            ->assertStatus(202);

        $context = GenerationContext::query()->where('request_id', 'req-st-fs')->firstOrFail();
        $this->assertSame(['minimal-clean'], $context->active_templates);
    }

    public function test_starter_template_inspired_requires_matching_inspiration(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-st2', 'minimal-clean');

        $bad = $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-st2', 'req-bad', [
            'design_mode' => 'template_inspired',
            'template_inspiration' => ['template_id' => 'food-restaurant'],
        ]))
            ->assertStatus(422);
        $this->assertSame(
            'Starter template inspiration must match the project main template.',
            $bad->json('errors')['template_inspiration.template_id'] ?? null
        );

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-st2', 'req-good', [
            'design_mode' => 'template_inspired',
            'template_inspiration' => ['template_id' => 'minimal-clean'],
        ]))->assertStatus(202);
    }

    public function test_grow_allows_different_inspiration_and_surface3_order(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateGrowProject('proj-gr', 'minimal-clean');

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-gr', 'req-gr', [
            'package' => 'grow',
            'design_mode' => 'template_inspired',
            'template_inspiration' => ['template_id' => 'food-restaurant'],
        ]))->assertStatus(202);

        $context = GenerationContext::query()->where('request_id', 'req-gr')->firstOrFail();
        $this->assertSame(['minimal-clean', 'food-restaurant'], $context->active_templates);
        $this->assertSame('minimal-clean', Project::query()->where('project_id', 'proj-gr')->value('selected_template_id'));
    }

    public function test_entitlement_package_mismatch_rejects(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-mis', 'minimal-clean');

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-mis', 'req-mis', [
            'package' => 'grow',
        ]))
            ->assertStatus(422)
            ->assertJsonPath('errors.package', 'package must match the active subscription plan.');
    }

    public function test_entitlement_pro_and_elite_package_mismatch_with_starter_or_grow_sub(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-ent', 'minimal-clean');

        foreach (['pro', 'elite'] as $package) {
            $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-ent', "req-{$package}", [
                'package' => $package,
            ]))->assertStatus(422);
        }

        $this->authenticateGrowProject('proj-gr-ent', 'minimal-clean');
        foreach (['pro', 'elite'] as $package) {
            $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-gr-ent', "req-g-{$package}", [
                'package' => $package,
            ]))->assertStatus(422);
        }
    }

    public function test_entitlement_duplicate_active_grow_rows_reject(): void
    {
        $this->bindAcceptingStub();
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'dgrow-'.Str::lower(Str::random(6)),
            'name' => 'DGrow',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::create(['tenant_id' => $tenant->id, 'plan_code' => 'grow', 'status' => 'active', 'starts_at' => now()]);
        if (DB::getDriverName() === 'pgsql') {
            $caught = null;
            try {
                DB::transaction(static function () use ($tenant): void {
                    Subscription::create(['tenant_id' => $tenant->id, 'plan_code' => 'grow', 'status' => 'active', 'starts_at' => now()]);
                });
            } catch (QueryException $e) {
                $caught = $e;
            }
            $this->assertNotNull($caught, 'Expected PostgreSQL partial unique index subscriptions_one_active_per_tenant to reject duplicate active row.');
            $this->assertSame('23505', (string) ($caught->errorInfo[0] ?? $caught->getCode()));
            $this->assertStringContainsString('subscriptions_one_active_per_tenant', $caught->getMessage());
            $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->count());

            return;
        }
        Subscription::create(['tenant_id' => $tenant->id, 'plan_code' => 'grow', 'status' => 'active', 'starts_at' => now()]);
        Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj-2grow',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'G',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $user->id,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-2grow', 'req-2g', ['package' => 'grow']))
            ->assertStatus(422)
            ->assertJsonPath('errors.entitlement', 'Multiple active subscriptions exist for this tenant.');
    }

    public function test_entitlement_multiple_active_subscriptions_reject(): void
    {
        $this->bindAcceptingStub();
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'dup-'.Str::lower(Str::random(6)),
            'name' => 'Dup',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        if (DB::getDriverName() === 'pgsql') {
            $caught = null;
            try {
                DB::transaction(static function () use ($tenant): void {
                    Subscription::create([
                        'tenant_id' => $tenant->id,
                        'plan_code' => 'free',
                        'status' => 'active',
                        'starts_at' => now(),
                    ]);
                });
            } catch (QueryException $e) {
                $caught = $e;
            }
            $this->assertNotNull($caught, 'Expected PostgreSQL partial unique index subscriptions_one_active_per_tenant to reject duplicate active row.');
            $this->assertSame('23505', (string) ($caught->errorInfo[0] ?? $caught->getCode()));
            $this->assertStringContainsString('subscriptions_one_active_per_tenant', $caught->getMessage());
            $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->count());

            return;
        }
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj-dup',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Dup',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $user->id,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-dup', 'req-dup'))
            ->assertStatus(422)
            ->assertJsonPath('errors.entitlement', 'Multiple active subscriptions exist for this tenant.');
    }

    public function test_entitlement_zero_active_subscriptions_rejects_design_generation(): void
    {
        $this->bindAcceptingStub();
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'nosub-'.Str::lower(Str::random(6)),
            'name' => 'NoSub',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        Project::create([
            'tenant_id' => $tenant->id,
            'project_id' => 'proj-nosub',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'No sub',
            'selected_template_id' => 'minimal-clean',
            'created_by_user_id' => $user->id,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-nosub', 'req-nosub'))
            ->assertStatus(422)
            ->assertJsonPath('errors.entitlement', 'No active subscription exists for this tenant.');
    }

    public function test_entitlement_pro_plan_with_matching_package_rejects_design_generation(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-pro', 'minimal-clean', 'pro');

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-pro', 'req-pro', [
            'package' => 'pro',
        ]))
            ->assertStatus(422)
            ->assertJsonPath('errors.entitlement', 'Pro and Elite template policy is not available.');
    }

    public function test_entitlement_elite_plan_with_matching_package_rejects_design_generation(): void
    {
        $this->bindAcceptingStub();
        $this->authenticateForProject('proj-elite', 'minimal-clean', 'elite');

        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-elite', 'req-elite', [
            'package' => 'elite',
        ]))
            ->assertStatus(422)
            ->assertJsonPath('errors.entitlement', 'Pro and Elite template policy is not available.');
    }

    public function test_outbound_webhook_retains_full_catalogue_surface2(): void
    {
        $captured = null;
        $this->bindAcceptingStub(function (array $payload) use (&$captured): InvokeClassification {
            $captured = $payload;

            return InvokeClassification::accepted202('job-s2');
        });

        $this->authenticateForProject('proj-s2', 'minimal-clean');
        $this->postJson('/api/ai/design-generations', $this->generationPayload('proj-s2', 'req-s2'))
            ->assertStatus(202);

        $this->assertSame(ActiveTemplateCatalogue::ids(), $captured['active_templates']);
        $this->assertArrayNotHasKey('template_profiles', $captured);
    }

    public function test_malaysian_sme_20_templates_create_and_invoke_with_optional_profiles(): void
    {
        $this->assertGreaterThanOrEqual(20, count(ActiveTemplateCatalogue::ids()));

        config(['services.vividai.send_template_profiles' => true]);

        $captured = null;
        $this->bindAcceptingStub(function (array $payload) use (&$captured): InvokeClassification {
            $captured = $payload;

            return InvokeClassification::accepted202('job-my-20');
        });

        $this->onboardedUser();
        $created = $this->postJson('/api/projects', [
            'display_name' => 'Klinik Mesra Damai',
            'selected_template_id' => 'klinik-kesihatan',
        ])->assertCreated();

        $projectId = (string) $created->json('project_id');

        $this->postJson('/api/ai/design-generations', $this->generationPayload($projectId, 'req-klinik-1', [
            'design_mode' => 'template_inspired',
            'template_inspiration' => ['template_id' => 'klinik-kesihatan'],
            'business' => [
                'name' => 'Klinik Mesra Damai',
                'category' => 'healthcare_clinic',
                'description' => 'Klinik keluarga & pergigian.',
            ],
        ]))->assertStatus(202);

        $this->assertIsArray($captured);
        $this->assertContains('klinik-kesihatan', $captured['active_templates']);
        $this->assertContains('pelancongan-umrah', $captured['active_templates']);
        $this->assertContains('fotografi-kreatif', $captured['active_templates']);
        $this->assertSame('healthcare_clinic', $captured['template_profiles']['klinik-kesihatan']['business_category'] ?? null);
    }

    private function onboardedUser(): User
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        return $user;
    }

    /**
     * @param  callable(array<string, mixed>): InvokeClassification|null  $classifier
     */
    private function bindAcceptingStub(?callable $classifier = null): void
    {
        $default = fn (array $payload): InvokeClassification => InvokeClassification::accepted202('job-default');
        $fn = $classifier ?? $default;

        $this->app->instance(DesignInvokeStub::class, new class($fn) implements DesignInvokeStub
        {
            public function __construct(private $fn) {}

            public function classify(array $payload): InvokeClassification
            {
                return ($this->fn)($payload);
            }
        });
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function generationPayload(string $projectId, string $requestId, array $overrides = []): array
    {
        return array_merge([
            'project_id' => $projectId,
            'request_id' => $requestId,
            'page_count' => 1,
            'package' => 'free',
            'design_mode' => 'from_scratch',
            'language' => 'ms',
            'business' => [
                'name' => 'Kedai',
                'category' => 'retail',
                'description' => 'Ujian TMPL.',
            ],
        ], $overrides);
    }
}