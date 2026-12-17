<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\BillingCheckoutSession;
use App\Models\BillingPriceSnapshot;
use App\Models\BillingRecurringConsent;
use App\Models\BillingWebhookEvent;
use App\Models\PlatformAuditEvent;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\Billing\PayPal\PayPalSandboxProvider;
use App\Services\Billing\PayPal\PayPalWebhookProcessor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformWebhookReplayVerificationTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_replay_already_processed_is_idempotent(): void
    {
        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-IDEMP',
            'event_type' => 'BILLING.SUBSCRIPTION.CANCELLED',
            'processing_status' => 'processed',
            'processed_at' => now(),
            'payload_summary' => ['resource_id' => 'I-IDEMP'],
        ]);

        $processor = app(PayPalWebhookProcessor::class);
        $outcome = $processor->replayStoredEvent($event, app(PayPalSandboxProvider::class));

        $this->assertSame(['outcome' => 'already_processed'], $outcome);
        $this->assertSame('processed', $event->fresh()->processing_status);
    }

    public function test_replay_activation_with_checkout_session_activates_grow(): void
    {
        $tenant = Tenant::create(['slug' => 'w-'.Str::random(4), 'name' => 'W', 'status' => 'active']);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $user = User::factory()->create();
        $snapshot = BillingPriceSnapshot::create([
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
        $session = BillingCheckoutSession::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'billing_price_snapshot_id' => $snapshot->id,
            'billing_recurring_consent_id' => $consent->id,
            'plan_code' => 'grow',
            'payment_provider' => 'paypal_sandbox',
            'status' => 'approval_pending',
            'provider_subscription_id' => 'I-REPLAY-ACT',
        ]);
        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-ACT',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'processing_status' => 'failed',
            'payload_summary' => [
                'resource_id' => 'I-REPLAY-ACT',
                'resource_status' => 'ACTIVE',
            ],
        ]);

        $processor = app(PayPalWebhookProcessor::class);
        $outcome = $processor->replayStoredEvent($event, app(PayPalSandboxProvider::class));

        $this->assertSame(['outcome' => 'processed'], $outcome);
        $this->assertSame('completed', $session->fresh()->status);
        $this->assertSame('grow', Subscription::query()->where('tenant_id', $tenant->id)->where('status', 'active')->value('plan_code'));
    }

    public function test_replay_activation_without_checkout_session_still_marks_processed(): void
    {
        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-NOSESSION',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'processing_status' => 'failed',
            'payload_summary' => ['resource_id' => 'I-MISSING'],
        ]);

        $processor = app(PayPalWebhookProcessor::class);
        $outcome = $processor->replayStoredEvent($event, app(PayPalSandboxProvider::class));

        $this->assertSame(['outcome' => 'processed'], $outcome);
        $this->assertSame('processed', $event->fresh()->processing_status);
    }

    public function test_replay_missing_resource_id_does_not_mark_processed(): void
    {
        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-NORES',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'processing_status' => 'failed',
            'payload_summary' => [],
        ]);

        $processor = app(PayPalWebhookProcessor::class);
        $outcome = $processor->replayStoredEvent($event, app(PayPalSandboxProvider::class));

        $this->assertSame(['outcome' => 'missing_resource_id'], $outcome);
        $this->assertSame('failed', $event->fresh()->processing_status);
    }

    public function test_platform_api_replay_records_audit_for_processed_and_missing_resource(): void
    {
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        [, $token] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-AUDIT',
            'event_type' => 'BILLING.SUBSCRIPTION.CANCELLED',
            'processing_status' => 'failed',
            'payload_summary' => [],
        ]);

        $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/billing/webhook-events/'.$event->id.'/replay') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.outcome', 'missing_resource_id');

        $audit = PlatformAuditEvent::query()->where('action', 'billing.webhook_replayed')->latest('created_at')->first();
        $this->assertNotNull($audit);
        $this->assertSame('missing_resource_id', $audit->metadata['outcome'] ?? null);
    }
}
