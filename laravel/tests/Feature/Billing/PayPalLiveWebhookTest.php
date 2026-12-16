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

class PayPalLiveWebhookTest extends TestCase
{
    use RefreshDatabase;

    public function test_live_activated_webhook_activates_grow_subscription(): void
    {
        Http::fake([
            'api-m.paypal.com/v1/oauth2/token' => Http::response(['access_token' => 'tok', 'expires_in' => 3600], 200),
            'api-m.paypal.com/v1/notifications/verify-webhook-signature' => Http::response([
                'verification_status' => 'SUCCESS',
            ], 200),
        ]);

        config([
            'billing.paypal_live.client_id' => 'live-id',
            'billing.paypal_live.client_secret' => 'live-secret',
            'billing.paypal_live.webhook_id' => 'live-wh',
        ]);

        $user = User::factory()->create();
        $tenant = Tenant::create([
            'slug' => 'live-wh-tenant',
            'name' => 'Live Webhook Tenant',
            'status' => 'active',
        ]);
        Subscription::create([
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
            'amount' => '29.00',
            'currency' => 'MYR',
            'catalog_version' => 'live-test',
            'sandbox_test_only' => false,
            'created_at' => now(),
        ]);

        $consent = BillingRecurringConsent::create([
            'user_id' => $user->id,
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '29.00',
            'currency' => 'MYR',
            'consent_text_version' => 'test',
            'accepted_at' => now(),
        ]);

        BillingCheckoutSession::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'billing_price_snapshot_id' => $snapshot->id,
            'billing_recurring_consent_id' => $consent->id,
            'plan_code' => 'grow',
            'payment_provider' => 'paypal_live',
            'status' => 'approval_pending',
            'provider_subscription_id' => 'I-LIVE-WEBHOOK',
        ]);

        $payload = [
            'id' => 'WH-LIVE-EVENT-1',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'resource' => [
                'id' => 'I-LIVE-WEBHOOK',
                'status' => 'ACTIVE',
                'plan_id' => 'P-LIVE-GROW',
            ],
        ];

        $this->postJson('/api/webhooks/paypal/live', $payload, [
            'paypal-transmission-id' => 'tx-live-1',
            'paypal-transmission-time' => now()->toIso8601String(),
            'paypal-cert-url' => 'https://api.paypal.com/cert',
            'paypal-auth-algo' => 'SHA256withRSA',
            'paypal-transmission-sig' => 'sig',
        ])->assertOk();

        $this->assertDatabaseHas('billing_webhook_events', [
            'payment_provider' => 'paypal_live',
            'provider_event_id' => 'WH-LIVE-EVENT-1',
            'processing_status' => 'processed',
        ]);

        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'status' => 'active',
            'payment_provider' => 'paypal_live',
            'provider_subscription_id' => 'I-LIVE-WEBHOOK',
        ]);
    }
}