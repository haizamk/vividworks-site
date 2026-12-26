<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\BillingCheckoutSession;
use App\Models\BillingPriceSnapshot;
use App\Models\BillingRecurringConsent;
use App\Models\BillingWebhookEvent;
use App\Models\PlatformAuditEvent;
use App\Models\Promotion;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi;
use Tests\TestCase;

class PlatformAdminCommercialTest extends TestCase
{
    use InteractsWithPlatformAdminApi;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true);
    }

    public function test_promotions_crud_filters_validation_and_audit(): void
    {
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN');
        [, $adminToken] = $this->createPlatformStaffUser('ADMIN');
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');

        // SUPPORT denied on view and mutate
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/promotions')
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->postJson('/api/platform/admin/promotions', [
                'code' => 'NOPE',
                'label' => 'Denied',
                'discount_type' => 'percent',
                'discount_value' => 10,
            ])
            ->assertForbidden();

        // Validation: percent > 100
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->postJson('/api/platform/admin/promotions', [
                'code' => 'over100',
                'label' => 'Invalid Percent',
                'discount_type' => 'percent',
                'discount_value' => 120,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['discount_value']);

        // Create (lowercase normalized to uppercase)
        $createRes = $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->postJson('/api/platform/admin/promotions', [
                'code' => 'raya2027',
                'label' => 'Promosi Raya 2027',
                'description' => 'Diskaun khas musim perayaan',
                'discount_type' => 'percent',
                'discount_value' => 25,
                'plan_code' => 'grow',
                'max_redemptions' => 50,
                'starts_at' => '2027-01-01',
                'ends_at' => '2027-01-31',
                'is_active' => true,
                'show_on_frontpage' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('data.code', 'RAYA2027')
            ->assertJsonPath('data.is_active', true);

        $promoId = (string) $createRes->json('data.id');

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'promotion.created')
                ->where('target_id', $promoId)
                ->exists(),
        );

        // Duplicate code (case-insensitive via normalization)
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->postJson('/api/platform/admin/promotions', [
                'code' => 'raya2027',
                'label' => 'Duplicate',
                'discount_type' => 'fixed',
                'discount_value' => 10,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['code']);

        // Create second inactive fixed promotion for all plans
        $second = Promotion::query()->create([
            'code' => 'FLAT15',
            'label' => 'Potongan RM15',
            'discount_type' => 'fixed',
            'discount_value' => 15,
            'currency' => 'MYR',
            'plan_code' => null,
            'redemptions_count' => 3,
            'is_active' => false,
            'show_on_frontpage' => false,
        ]);

        // Index with filters keeps overall KPI meta intact
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/promotions?status=active&plan_code=grow&discount_type=percent&q=raya')
            ->assertOk()
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.filtered_total', 1)
            ->assertJsonPath('meta.active_count', 1)
            ->assertJsonPath('meta.total_redemptions', 3)
            ->assertJsonPath('data.0.code', 'RAYA2027');

        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->getJson('/api/platform/admin/promotions?plan_code=all_plans&status=inactive')
            ->assertOk()
            ->assertJsonPath('meta.filtered_total', 1)
            ->assertJsonPath('data.0.id', $second->id);

        // Update validation: ends_at < starts_at
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->patchJson('/api/platform/admin/promotions/'.$promoId, [
                'starts_at' => '2027-02-10',
                'ends_at' => '2027-02-01',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['ends_at']);

        // Update validation: percent > 100
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->patchJson('/api/platform/admin/promotions/'.$promoId, [
                'discount_value' => 150,
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['discount_value']);

        // Valid update + audit
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->patchJson('/api/platform/admin/promotions/'.$promoId, [
                'label' => 'Promosi Raya Dikemas Kini',
                'is_active' => false,
            ])
            ->assertOk()
            ->assertJsonPath('data.label', 'Promosi Raya Dikemas Kini')
            ->assertJsonPath('data.is_active', false);

        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'promotion.updated')
                ->where('target_id', $promoId)
                ->exists(),
        );

        // Delete + audit
        $this->withHeaders($this->platformAdminHeadersForRequest($adminToken))
            ->deleteJson('/api/platform/admin/promotions/'.$promoId)
            ->assertOk()
            ->assertJsonPath('deleted', true);

        $this->assertDatabaseMissing('promotions', ['id' => $promoId]);
        $this->assertTrue(
            PlatformAuditEvent::query()
                ->where('action', 'promotion.deleted')
                ->where('target_id', $promoId)
                ->exists(),
        );
    }

    public function test_payment_transactions_enrichment_filters_and_rbac(): void
    {
        $owner = User::factory()->create();
        $tenant = Tenant::query()->create([
            'slug' => 'kafe-merdeka-'.Str::lower(Str::random(4)),
            'name' => 'Kafe Merdeka Enterprise',
            'status' => 'active',
        ]);

        $snapshot = BillingPriceSnapshot::query()->create([
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '49.90',
            'currency' => 'MYR',
            'sandbox_test_only' => false,
            'created_at' => now(),
        ]);

        $consent = BillingRecurringConsent::query()->create([
            'user_id' => $owner->id,
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '49.90',
            'currency' => 'MYR',
            'consent_text_version' => 'v1',
            'accepted_at' => now(),
        ]);

        BillingCheckoutSession::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $owner->id,
            'billing_price_snapshot_id' => $snapshot->id,
            'billing_recurring_consent_id' => $consent->id,
            'plan_code' => 'grow',
            'status' => 'pending',
            'payment_provider' => 'paypal_live',
            'provider_subscription_id' => 'I-SUB-LIVE-001',
            'expires_at' => now()->addHour(),
        ]);

        BillingWebhookEvent::query()->create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'WH-EVT-999',
            'event_type' => 'BILLING.SUBSCRIPTION.ACTIVATED',
            'processing_status' => 'processed',
            'payload_summary' => ['resource_id' => 'I-SUB-SBX-001'],
        ]);

        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN');

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/payment-transactions')
            ->assertForbidden();

        // Filter by source=checkout_session and search by Akaun Perniagaan name
        $res = $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->getJson('/api/platform/admin/payment-transactions?source=checkout_session&q=Merdeka')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.tenant_id', $tenant->id)
            ->assertJsonPath('data.0.tenant_name', 'Kafe Merdeka Enterprise')
            ->assertJsonPath('data.0.tenant_slug', $tenant->slug)
            ->assertJsonPath('data.0.plan_code', 'grow')
            ->assertJsonPath('data.0.source', 'checkout_session');

        $this->assertNotEmpty($res->json('data.0.external_reference'));

        // Filter by source=webhook_event
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->getJson('/api/platform/admin/payment-transactions?source=webhook_event&q=WH-EVT-999')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.event_type', 'BILLING.SUBSCRIPTION.ACTIVATED')
            ->assertJsonPath('data.0.source', 'webhook_event');

        // Checkout sessions endpoint also includes tenant_name
        $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
            ->getJson('/api/platform/admin/billing/checkout-sessions?tenant_id='.$tenant->id)
            ->assertOk()
            ->assertJsonPath('data.0.tenant_name', 'Kafe Merdeka Enterprise');
    }

    public function test_accounting_summary_periods_empty_and_with_payments(): void
    {
        [, $supportToken] = $this->createPlatformStaffUser('SUPPORT');
        [, $billingToken] = $this->createPlatformStaffUser('BILLING_ADMIN');

        $this->withHeaders($this->platformAdminHeadersForRequest($supportToken))
            ->getJson('/api/platform/admin/accounting/summary')
            ->assertForbidden();

        // When billing_payments table is absent, returns clean zero summary
        foreach (['daily', 'weekly', 'monthly', 'yearly', 'all'] as $period) {
            $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
                ->getJson('/api/platform/admin/accounting/summary?period='.$period)
                ->assertOk()
                ->assertJsonPath('period', $period)
                ->assertJsonPath('summary.gross_revenue', 0)
                ->assertJsonPath('summary.paid_transactions', 0)
                ->assertJsonPath('summary.pending_amount', 0)
                ->assertJsonPath('summary.pending_transactions', 0)
                ->assertJsonPath('summary.failed_transactions', 0)
                ->assertJsonPath('summary.total_transactions', 0);
        }

        // Verify aggregation + tenant_name when billing_payments table exists
        $tenant = Tenant::query()->create([
            'slug' => 'akaun-bayar-'.Str::lower(Str::random(4)),
            'name' => 'Syarikat Bayar Sdn Bhd',
            'status' => 'active',
        ]);

        Schema::create('billing_payments', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id')->nullable();
            $table->string('plan_code', 32)->nullable();
            $table->integer('amount_sen');
            $table->string('currency', 8)->default('MYR');
            $table->string('status', 32);
            $table->timestamps();
        });

        try {
            $now = now();
            DB::table('billing_payments')->insert([
                [
                    'id' => (string) Str::uuid(),
                    'tenant_id' => $tenant->id,
                    'plan_code' => 'grow',
                    'amount_sen' => 4990,
                    'currency' => 'MYR',
                    'status' => 'completed',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'id' => (string) Str::uuid(),
                    'tenant_id' => $tenant->id,
                    'plan_code' => 'pro',
                    'amount_sen' => 9990,
                    'currency' => 'MYR',
                    'status' => 'pending',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                [
                    'id' => (string) Str::uuid(),
                    'tenant_id' => $tenant->id,
                    'plan_code' => 'grow',
                    'amount_sen' => 4990,
                    'currency' => 'MYR',
                    'status' => 'failed',
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
            ]);

            $this->withHeaders($this->platformAdminHeadersForRequest($billingToken))
                ->getJson('/api/platform/admin/accounting/summary?period=monthly')
                ->assertOk()
                ->assertJsonPath('summary.gross_revenue', 49.9)
                ->assertJsonPath('summary.paid_transactions', 1)
                ->assertJsonPath('summary.pending_amount', 99.9)
                ->assertJsonPath('summary.pending_transactions', 1)
                ->assertJsonPath('summary.failed_transactions', 1)
                ->assertJsonPath('summary.total_transactions', 3)
                ->assertJsonPath('transactions.0.tenant_name', 'Syarikat Bayar Sdn Bhd');
        } finally {
            Schema::dropIfExists('billing_payments');
        }
    }
}
