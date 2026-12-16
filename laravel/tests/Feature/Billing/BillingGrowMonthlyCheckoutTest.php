<?php

namespace Tests\Feature\Billing;

use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BillingGrowMonthlyCheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_requires_recurring_consent(): void
    {
        [$user, $tenant] = $this->onboardedUserWithFree();
        Sanctum::actingAs($user);

        $this->postJson('/api/billing/grow-monthly/checkout', [])
            ->assertUnprocessable();
    }

    public function test_checkout_creates_session_and_returns_approve_url(): void
    {
        Http::fake([
            'api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok', 'expires_in' => 3600], 200),
            'api-m.sandbox.paypal.com/v1/billing/subscriptions' => Http::response([
                'id' => 'I-TEST-SUB',
                'status' => 'APPROVAL_PENDING',
                'links' => [
                    ['rel' => 'approve', 'href' => 'https://sandbox.paypal.com/approve/test'],
                ],
            ], 201),
        ]);

        [$user, $tenant] = $this->onboardedUserWithFree();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/billing/grow-monthly/checkout', [
            'recurring_consent' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('status', 'approval_pending')
            ->assertJsonPath('approve_url', 'https://sandbox.paypal.com/approve/test');

        $this->assertDatabaseHas('billing_checkout_sessions', [
            'tenant_id' => $tenant->id,
            'provider_subscription_id' => 'I-TEST-SUB',
            'status' => 'approval_pending',
        ]);
        $this->assertDatabaseCount('billing_price_snapshots', 1);
        $this->assertDatabaseCount('billing_recurring_consents', 1);
    }

    /**
     * @return array{0: User, 1: Tenant}
     */
    private function onboardedUserWithFree(): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $tenant = Tenant::create([
            'slug' => 'test-tenant',
            'name' => 'Test Tenant',
            'status' => 'active',
        ]);
        TenantMembership::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'role' => 'owner',
            'joined_at' => now(),
        ]);
        \App\Models\Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        return [$user, $tenant];
    }
}