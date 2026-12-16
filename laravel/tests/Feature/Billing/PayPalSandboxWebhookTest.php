<?php

namespace Tests\Feature\Billing;

use App\Models\BillingCheckoutSession;
use App\Models\BillingPriceSnapshot;
use App\Models\BillingRecurringConsent;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class PayPalSandboxWebhookTest extends TestCase
{
    use RefreshDatabase;

    public function test_activated_webhook_ends_free_and_creates_grow_subscription(): void
    {
        Http::fake([
            'api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok', 'expires_in' => 3600], 200),
            'api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature' => Http::response([
                'verification_status' => 'SUCCESS',
            ], 200),
        ]);

        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'wh-tenant',
            'name' => 'Webhook Tenant',
            'status' => 'active',
        ]);
        $free = Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now()->subDay(),
        ]);

        $snapshot = BillingPriceSnapshot::create([
            'id' => (string) Str::uuid(),
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '1.00',
            'currency' => 'USD',
            'catalog_version' => 'test',
            'sandbox_test_only' => true,
            'created_at' => now(),
        ]);

        $consent = BillingRecurringConsent::create([
            'user_id' => $user->id,
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '1.00',
            'currency' => 'USD',
            'consent_text_version' => 'test',
            'accepted_at' => now(),
        ]);

        BillingCheckoutSession::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'billing_price_snapshot_id' => $snapshot->id,
            'billing_recurring_consent_id' => $consent->id,
            'plan_code' => 'grow',
            'payment_provider' => 'paypal_sandbox',
            'status' => 'approval_pending',
            'provider_subscription_id' => 'I-WEBHOOK-TEST',
        ]);

        $payload = [
            'id' => 'WH-TEST-EVENT-1',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'resource' => [
                'id' => 'I-WEBHOOK-TEST',
                'status' => 'ACTIVE',
                'plan_id' => 'P-TEST-GROW-MONTHLY',
            ],
        ];

        $this->postJson('/api/webhooks/paypal/sandbox', $payload, [
            'paypal-transmission-id' => 'tx-1',
            'paypal-transmission-time' => now()->toIso8601String(),
            'paypal-cert-url' => 'https://api.sandbox.paypal.com/cert',
            'paypal-auth-algo' => 'SHA256withRSA',
            'paypal-transmission-sig' => 'sig',
        ])->assertOk();

        $free->refresh();
        $this->assertSame('ended', $free->status);
        $this->assertNotNull($free->ends_at);

        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'status' => 'active',
            'provider_subscription_id' => 'I-WEBHOOK-TEST',
        ]);

        $this->postJson('/api/webhooks/paypal/sandbox', $payload, [
            'paypal-transmission-id' => 'tx-1',
            'paypal-transmission-time' => now()->toIso8601String(),
            'paypal-cert-url' => 'https://api.sandbox.paypal.com/cert',
            'paypal-auth-algo' => 'SHA256withRSA',
            'paypal-transmission-sig' => 'sig',
        ])->assertOk();

        $this->assertSame(1, Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->count());
    }

    public function test_invalid_signature_is_rejected(): void
    {
        Http::fake([
            'api-m.sandbox.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok', 'expires_in' => 3600], 200),
            'api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature' => Http::response([
                'verification_status' => 'FAILURE',
            ], 200),
        ]);

        $this->postJson('/api/webhooks/paypal/sandbox', [
            'id' => 'WH-BAD',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'resource' => ['id' => 'I-NONE', 'status' => 'ACTIVE'],
        ], [
            'paypal-transmission-id' => 'tx-bad',
            'paypal-transmission-time' => now()->toIso8601String(),
            'paypal-cert-url' => 'https://api.sandbox.paypal.com/cert',
            'paypal-auth-algo' => 'SHA256withRSA',
            'paypal-transmission-sig' => 'sig',
        ])->assertStatus(400);
    }
}