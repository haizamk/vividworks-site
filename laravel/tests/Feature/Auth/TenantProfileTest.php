<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TenantProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_tenant_profile_requires_onboarding(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->getJson('/api/tenant')
            ->assertNotFound()
            ->assertJsonPath('onboarded', false);
    }

    public function test_tenant_profile_returns_slug_and_publish_host(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/onboarding')->assertCreated();

        $this->getJson('/api/tenant')
            ->assertOk()
            ->assertJsonPath('onboarded', true)
            ->assertJsonPath('plan_code', 'free')
            ->assertJsonStructure([
                'tenant_id',
                'slug',
                'publish_parent_host',
                'default_site_url',
            ]);
    }
}