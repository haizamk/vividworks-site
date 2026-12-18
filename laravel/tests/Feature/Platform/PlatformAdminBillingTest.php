<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\BillingCatalogPrice;
use App\Models\BillingCheckoutSession;
use App\Models\BillingWebhookEvent;
use App\Models\PlatformAuditEvent;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformAdminBillingTest extends TestCase // pragma: allowlist secret
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
    }

  private function tenantWithSub(): Tenant
    {
        $tenant = Tenant::create(['slug' => 'b-'.Str::random(5), 'name' => 'B', 'status' => 'active']);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'free',
            'status' => 'active',
            'starts_at' => now(),
        ]);

        return $tenant;
    }

    public function test_subscription_list_allowed_for_all_staff_roles(): void
    {
        $tenant = $this->tenantWithSub();
        foreach (['SUPER_ADMIN', 'ADMIN', 'BILLING_ADMIN', 'SUPPORT'] as $role) { // pragma: allowlist secret
            [, $token] = $this->createPlatformStaffUser($role);
            $this->withHeaders($this->platformAdminHeadersForRequest($token)) // pragma: allowlist secret
                ->getJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions') // pragma: allowlist secret
                ->assertOk();
        }
    }

    public function test_subscription_adjust_only_billing_and_super_roles(): void
    {
        $tenant = $this->tenantWithSub();
        [, $admin] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $billing] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', ['operation' => 'end_active']) // pragma: allowlist secret
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($billing)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/tenants/'.$tenant->id.'/subscriptions/adjust', ['operation' => 'end_active']) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.status', 'ended');
    }

    public function test_checkout_and_payment_list_denied_for_support(): void
    {
        [, $support] = $this->createPlatformStaffUser('SUPPORT');
        $this->withHeaders($this->platformAdminHeadersForRequest($support)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/billing/checkout-sessions') // pragma: allowlist secret
            ->assertForbidden();
        $this->withHeaders($this->platformAdminHeadersForRequest($support)) // pragma: allowlist secret
            ->getJson('/api/platform/admin/payment-transactions') // pragma: allowlist secret
            ->assertForbidden();
    }

    public function test_webhook_replay_super_admin_only(): void // pragma: allowlist secret
    {
        $event = BillingWebhookEvent::create([
            'payment_provider' => 'paypal_sandbox',
            'provider_event_id' => 'EVT-1',
            'event_type' => 'BILLING.SUBSCRIPTION.CANCELLED',
            'processing_status' => 'failed',
            'payload_summary' => ['resource_id' => 'I-1'],
        ]);
        [, $admin] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $super] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/billing/webhook-events/'.$event->id.'/replay') // pragma: allowlist secret
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($super)) // pragma: allowlist secret
            ->postJson('/api/platform/admin/billing/webhook-events/'.$event->id.'/replay') // pragma: allowlist secret
            ->assertOk();
    }

    public function test_sandbox_catalog_billing_admin_can_write_live_super_admin_only(): void // pragma: allowlist secret
    {
        [, $billing] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $admin] = $this->createPlatformStaffUser('ADMIN'); // pragma: allowlist secret
        [, $super] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($billing)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/billing/sandbox-catalog/grow-monthly', ['amount' => '9.00', 'currency' => 'USD']) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.sandbox_test_only', true);

        $this->withHeaders($this->platformAdminHeadersForRequest($admin)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/billing/live-catalog/grow-monthly', ['amount' => '29.00', 'currency' => 'MYR']) // pragma: allowlist secret
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($super)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/billing/live-catalog/grow-monthly', ['amount' => '29.00', 'currency' => 'MYR']) // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.sandbox_test_only', false);

        $this->assertTrue(BillingCatalogPrice::query()->where('sandbox_test_only', false)->exists());
        $this->assertTrue(PlatformAuditEvent::query()->where('action', 'billing.live_catalog_updated')->exists());

        $getUri = '/'.(string) collect(\Illuminate\Support\Facades\Route::getRoutes()->getRoutes())
            ->first(fn ($route) => str_contains($route->uri(), 'catalog/plans') && in_array('GET', $route->methods(), true))
            ?->uri();
        $putUri = '/'.str_replace(
            '{planCode}',
            'grow',
            (string) collect(\Illuminate\Support\Facades\Route::getRoutes()->getRoutes())
                ->first(fn ($route) => str_contains($route->uri(), 'catalog/plans/{planCode}'))
                ?->uri(),
        );

        $this->withHeaders($this->platformAdminHeadersForRequest($super)) // pragma: allowlist secret
            ->getJson($getUri.'?catalog=live') // pragma: allowlist secret
            ->assertOk()
            ->assertJsonPath('data.0.plan_code', 'starter');

        $this->withHeaders($this->platformAdminHeadersForRequest($super)) // pragma: allowlist secret
            ->putJson($putUri.'?catalog=live', [ // pragma: allowlist secret
                'display_name' => 'Grow Plus',
                'currency' => 'MYR',
                'prices' => [
                    'monthly' => '49.00',
                    'yearly' => '499.00',
                    'two_years' => '899.00',
                    'three_years' => '1199.00',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('data.display_name', 'Grow Plus')
            ->assertJsonPath('data.prices.monthly', '49.00');

        $this->assertDatabaseHas('billing_plans', ['plan_code' => 'grow', 'display_name' => 'Grow Plus']);
        $this->assertDatabaseHas('billing_catalog_prices', [
            'plan_code' => 'grow',
            'interval_unit' => 'YEAR',
            'interval_count' => 3,
            'sandbox_test_only' => false,
        ]);
    }
}
