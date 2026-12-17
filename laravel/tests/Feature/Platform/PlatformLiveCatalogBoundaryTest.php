<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Services\Billing\BillingCatalogService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\Feature\Platform\Concerns\InteractsWithPlatformAdminApi; // pragma: allowlist secret
use Tests\TestCase;

class PlatformLiveCatalogBoundaryTest extends TestCase
{
    use InteractsWithPlatformAdminApi; // pragma: allowlist secret
    use RefreshDatabase;

    public function test_live_catalog_route_and_controller_require_super_admin_only(): void // pragma: allowlist secret
    {
        Http::fake();
        $this->enablePlatformAdminApi(true); // pragma: allowlist secret
        [, $billing] = $this->createPlatformStaffUser('BILLING_ADMIN'); // pragma: allowlist secret
        [, $super] = $this->createPlatformStaffUser('SUPER_ADMIN'); // pragma: allowlist secret

        $this->withHeaders($this->platformAdminHeadersForRequest($billing)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/billing/live-catalog/grow-monthly', [ // pragma: allowlist secret
                'amount' => '10.00',
                'currency' => 'MYR',
            ])
            ->assertForbidden();

        $this->withHeaders($this->platformAdminHeadersForRequest($super)) // pragma: allowlist secret
            ->putJson('/api/platform/admin/billing/live-catalog/grow-monthly', [ // pragma: allowlist secret
                'amount' => '10.00',
                'currency' => 'MYR',
            ])
            ->assertOk();

        Http::assertNothingSent();
    }

    public function test_upsert_live_grow_monthly_only_touches_local_catalog_table(): void
    {
        $row = app(BillingCatalogService::class)->upsertLiveGrowMonthly('12.00', 'myr');
        $this->assertFalse($row->sandbox_test_only);
        $this->assertSame('12.00', (string) $row->amount);
        $this->assertSame('MYR', $row->currency);
    }
}
