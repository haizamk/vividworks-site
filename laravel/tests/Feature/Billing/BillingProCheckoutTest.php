<?php

namespace Tests\Feature\Billing;

use App\Models\BillingCheckoutSession;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Billing\SubscriptionActivationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BillingProCheckoutTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config()->set('billing.default_provider', 'paypal_sandbox');
        config()->set('billing.paypal_sandbox.api_base', 'https://api-m.sandbox.paypal.com');
        config()->set('billing.paypal_sandbox.client_id', 'test-client-id');
        config()->set('billing.paypal_sandbox.client_secret', 'test-client-secret');
        config()->set('billing.paypal_sandbox.plan_pro_monthly_id', 'P-PRO-TEST-PLAN');
        config()->set('billing.paypal_sandbox.return_url', 'https://app.gosme.my/studio/langganan?paypal=return');
        config()->set('billing.paypal_sandbox.cancel_url', 'https://app.gosme.my/studio/langganan?paypal=cancel');
    }

    /**
     * @return array{user: User, tenant: Tenant}
     */
    private function createOnboardedUser(string $planCode = 'free'): array
    {
        $user = User::factory()->create(['email_verified_at' => now()]);
        $tenant = Tenant::create([
            'slug' => 'suite-'.uniqid(),
            'name' => 'Kedai Suite Test',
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
            'plan_code' => $planCode,
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        return ['user' => $user, 'tenant' => $tenant];
    }

    public function test_pro_monthly_consent_returns_gosme_suite_copy(): void
    {
        ['user' => $user] = $this->createOnboardedUser('free');
        Sanctum::actingAs($user);

        $this->getJson('/api/billing/pro-monthly/consent?billing_cycle=monthly')
            ->assertOk()
            ->assertJsonPath('plan_code', 'pro')
            ->assertJsonPath('currency', 'MYR');
    }

    public function test_pro_monthly_checkout_allows_upgrade_from_grow(): void
    {
        Http::fake([
            'api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok-1'], 200),
            'api-m.sandbox.paypal.com/v1/billing/subscriptions' => Http::response([
                'id' => 'I-PRO-SUB-1',
                'links' => [
                    ['rel' => 'approve', 'href' => 'https://www.sandbox.paypal.com/checkoutnow?token=BA-PRO-1'],
                ],
            ], 201),
        ]);

        ['user' => $user, 'tenant' => $tenant] = $this->createOnboardedUser('grow');
        Sanctum::actingAs($user);

        $res = $this->postJson('/api/billing/pro-monthly/checkout', [
            'recurring_consent' => true,
            'billing_cycle' => 'monthly',
        ])
            ->assertCreated()
            ->assertJsonPath('plan_code', 'pro')
            ->assertJsonPath('status', 'approval_pending');

        $session = BillingCheckoutSession::query()->whereKey($res->json('session_id'))->firstOrFail();
        $this->assertSame('pro', $session->plan_code);

        app(SubscriptionActivationService::class)->activateFromCheckoutSession($session, 'P-PRO-TEST-PLAN');

        $activeSub = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->firstOrFail();
        $this->assertSame('pro', $activeSub->plan_code);
        $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'ended')->count());
    }

    public function test_capture_order_activates_pro_with_expiry(): void
    {
        ['user' => $user, 'tenant' => $tenant] = $this->createOnboardedUser('free');

        Http::fake([
            'api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok-2'], 200),
            'api-m.sandbox.paypal.com/v2/checkout/orders/ORDER123/capture' => Http::response([
                'id' => 'ORDER123',
                'status' => 'COMPLETED',
                'purchase_units' => [[
                    'custom_id' => json_encode([
                        'tenant_id' => (string) $tenant->id,
                        'plan_code' => 'pro',
                        'billing_cycle' => 'yearly',
                        'months' => 12,
                    ]),
                ]],
            ], 201),
        ]);

        Sanctum::actingAs($user);

        $this->postJson('/api/billing/paypal/capture-order', ['order_id' => 'ORDER123'])
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('plan_code', 'pro')
            ->assertJsonPath('status', 'active');

        $sub = Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->firstOrFail();
        $this->assertSame('pro', $sub->plan_code);
        $this->assertNotNull($sub->ends_at);
    }
}
