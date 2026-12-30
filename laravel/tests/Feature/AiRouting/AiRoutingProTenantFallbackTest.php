<?php

namespace Tests\Feature\AiRouting;

use App\Models\AiRouting\AiPlan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AiRoutingProTenantFallbackTest extends TestCase
{
    use RefreshDatabase;

    public function test_pro_tenant_without_user_subscription_gets_100_monthly_image_quota(): void
    {
        AiPlan::query()->updateOrCreate(['code' => 'starter'], [
            'name' => 'Starter',
            'is_active' => true,
            'is_public' => true,
            'max_websites' => 1,
            'website_quota_mode' => 'lifetime',
            'max_subdomains' => 1,
            'image_quota_limit' => 6,
            'image_quota_mode' => 'lifetime',
        ]);
        AiPlan::query()->updateOrCreate(['code' => 'pro'], [
            'name' => 'Pro',
            'is_active' => true,
            'is_public' => false,
            'max_websites' => 30,
            'website_quota_mode' => 'active_cap',
            'max_subdomains' => 30,
            'image_quota_limit' => 100,
            'image_quota_mode' => 'billing_cycle',
        ]);

        $user = User::factory()->create(['email_verified_at' => now()]);
        $tenant = Tenant::create([
            'slug' => 'pro-fallback-test',
            'name' => 'Kedai Pro',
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
            'plan_code' => 'pro',
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        Sanctum::actingAs($user);

        $this->getJson('/api/ai-routing/quota')
            ->assertOk()
            ->assertJsonPath('plan.code', 'pro')
            ->assertJsonPath('plan.image_quota_limit', 100)
            ->assertJsonPath('plan.image_quota_mode', 'billing_cycle');
    }
}
