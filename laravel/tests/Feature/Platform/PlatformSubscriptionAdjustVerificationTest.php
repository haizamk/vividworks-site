<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\Billing\TenantSubscriptionAdminService; // pragma: allowlist secret
use App\Support\TemplateLab\TenantSubscriptionEntitlementResolver;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class PlatformSubscriptionAdjustVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_end_active_ends_subscription_and_blocks_entitlement(): void
    {
        $tenant = Tenant::create(['slug' => 'e-'.Str::random(4), 'name' => 'E', 'status' => 'active']);
        Subscription::create([
            'tenant_id' => $tenant->id,
            'plan_code' => 'grow',
            'status' => 'active',
            'starts_at' => now(),
        ]);
        $actor = \App\Models\User::factory()->create();

        $ended = app(TenantSubscriptionAdminService::class)->adjust($actor, $tenant, ['operation' => 'end_active']); // pragma: allowlist secret
        $this->assertSame('ended', $ended->status);
        $this->assertNotNull($ended->ends_at);

        $entitlement = app(TenantSubscriptionEntitlementResolver::class)->resolveForProjectCreate($tenant->id);
        $this->assertArrayHasKey('errors', $entitlement);
        $this->assertSame('No active subscription exists for this tenant.', $entitlement['errors']['entitlement'] ?? null);
    }
}
