<?php

namespace Tests\Feature\Auth;

use App\Models\Project;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class I2OnboardingTest extends TestCase
{
    use RefreshDatabase;

    public function test_onboarding_creates_tenant_membership_and_free_subscription(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/onboarding');

        $response->assertCreated()
            ->assertJsonPath('plan_code', 'free');

        $this->assertDatabaseHas('tenant_memberships', [
            'user_id' => $user->id,
            'role' => 'owner',
        ]);
        $this->assertDatabaseHas('subscriptions', [
            'plan_code' => 'free',
            'status' => 'active',
        ]);
        $this->assertSame(1, Tenant::query()->count());
    }

    public function test_onboarding_is_idempotent_when_tenant_has_active_grow_subscription(): void
    {
        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'grow-only',
            'name' => 'Grow Only',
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
            'plan_code' => 'grow',
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')
            ->assertOk()
            ->assertJsonPath('message', 'Onboarding sudah lengkap.');

        $this->assertSame(
            1,
            Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->count()
        );
    }

    public function test_onboarding_is_idempotent_for_same_user(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')->assertCreated();
        $count = Tenant::query()->count();

        $this->postJson('/api/onboarding')->assertOk();
        $this->assertSame($count, Tenant::query()->count());
        $this->assertSame(1, Subscription::query()->where('plan_code', 'free')->where('status', 'active')->count());
        $this->assertSame(1, TenantMembership::query()->where('user_id', $user->id)->count());
    }

    public function test_repeat_onboarding_does_not_duplicate_owner_membership_or_free_subscription(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')->assertCreated();
        $tenantId = Tenant::query()->firstOrFail()->id;

        $this->postJson('/api/onboarding')->assertOk();

        $this->assertSame(1, Tenant::query()->count());
        $this->assertSame(1, TenantMembership::query()->where('user_id', $user->id)->where('role', 'owner')->count());
        $this->assertSame(
            1,
            Subscription::query()
                ->where('tenant_id', $tenantId)
                ->where('plan_code', 'free')
                ->where('status', 'active')
                ->count()
        );
    }

    public function test_onboarding_ensures_subscription_when_membership_exists_without_subscription(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $tenant = Tenant::create([
            'slug' => 'orphan-sub',
            'name' => $user->name,
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $this->postJson('/api/onboarding')->assertOk();

        $this->assertSame(1, Tenant::query()->count());
        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
        ]);
    }

    public function test_unverified_user_cannot_onboard(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')->assertForbidden();

        $this->assertDatabaseCount('tenants', 0);
        $this->assertDatabaseCount('tenant_memberships', 0);
        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_verified_user_can_create_project_after_onboarding(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')->assertCreated();

        $response = $this->postJson('/api/projects', [
            'display_name' => 'Laman utama',
            'selected_template_id' => 'minimal-clean',
        ]);

        $response->assertCreated()
            ->assertJsonStructure(['project_id', 'public_id']);

        $projectId = $response->json('project_id');
        $this->assertIsString($projectId);
        $this->assertLessThanOrEqual(64, strlen($projectId));
        $this->assertStringStartsWith('vw_', $projectId);

        $this->assertDatabaseHas('projects', [
            'project_id' => $projectId,
        ]);
    }

    public function test_unverified_user_cannot_create_project(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/projects', ['display_name' => 'X'])
            ->assertForbidden();

        $this->assertDatabaseCount('projects', 0);
    }

    public function test_verified_user_cannot_create_project_without_onboarding(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/projects', ['display_name' => 'X'])
            ->assertForbidden();

        $this->assertDatabaseCount('projects', 0);
    }

    public function test_projects_are_isolated_per_user_tenant(): void
    {
        $userA = User::factory()->create();
        $userB = User::factory()->create();

        Sanctum::actingAs($userA);
        $this->postJson('/api/onboarding')->assertCreated();
        $projectA = $this->postJson('/api/projects', [
            'display_name' => 'A',
            'selected_template_id' => 'minimal-clean',
        ])->assertCreated()->json('project_id');

        Sanctum::actingAs($userB);
        $this->postJson('/api/onboarding')->assertCreated();
        $projectB = $this->postJson('/api/projects', [
            'display_name' => 'B',
            'selected_template_id' => 'minimal-clean',
        ])->assertCreated()->json('project_id');

        $this->assertNotSame($projectA, $projectB);
        $this->assertSame(2, Tenant::query()->count());

        $rowA = Project::query()->where('project_id', $projectA)->firstOrFail();
        $rowB = Project::query()->where('project_id', $projectB)->firstOrFail();
        $this->assertNotSame($rowA->tenant_id, $rowB->tenant_id);
    }

    public function test_project_public_id_is_uuid(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        $publicId = $this->postJson('/api/projects', [
            'display_name' => 'UUID',
            'selected_template_id' => 'minimal-clean',
        ])
            ->assertCreated()
            ->json('public_id');

        $this->assertMatchesRegularExpression(
            '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i',
            $publicId
        );
    }

    public function test_project_id_is_globally_unique(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);
        $this->postJson('/api/onboarding')->assertCreated();

        $tenant = Tenant::query()->firstOrFail();

        $this->expectException(\Illuminate\Database\QueryException::class);

        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_duplicate_test',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'One',
            'created_by_user_id' => $user->id,
        ]);
        Project::query()->create([
            'tenant_id' => $tenant->id,
            'project_id' => 'vw_duplicate_test',
            'public_id' => (string) Str::uuid(),
            'display_name' => 'Two',
            'created_by_user_id' => $user->id,
        ]);
    }

    public function test_onboarding_transaction_rolls_back_when_subscription_create_fails(): void
    {
        Subscription::creating(function (): void {
            throw new \RuntimeException('simulated subscription failure');
        });

        try {
            $user = User::factory()->create();
            Sanctum::actingAs($user);

            $this->postJson('/api/onboarding')->assertStatus(500);

            $this->assertDatabaseCount('tenants', 0);
            $this->assertDatabaseCount('tenant_memberships', 0);
            $this->assertDatabaseCount('subscriptions', 0);
        } finally {
            Subscription::flushEventListeners();
        }
    }

    public function test_onboarding_recheck_inside_transaction_returns_existing_without_duplicate(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $tenant = Tenant::create([
            'slug' => 'existing-personal',
            'name' => $user->name,
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);

        $this->postJson('/api/onboarding')->assertOk();
        $this->assertSame(1, Tenant::query()->count());
    }
}