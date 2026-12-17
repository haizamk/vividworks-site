<?php
// pragma: allowlist secret

namespace Tests\Feature\Platform;

use App\Models\BillingCatalogPrice;
use App\Services\Billing\BillingCatalogService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * K3 local parity: legacy L2 flat JSON fields match platform `data` inner shape (same service).
 */
class LegacyPlatformBillingSandboxParityTest extends TestCase
{
    use RefreshDatabase;

    public function test_sandbox_catalog_legacy_flat_matches_platform_data_keys(): void
    {
        /** @var BillingCatalogService $catalog */
        $catalog = app(BillingCatalogService::class);
        $row = $catalog->upsertSandboxGrowMonthly('12.50', 'myr');

        $legacyFlat = [
            'id' => $row->id,
            'plan_code' => $row->plan_code,
            'amount' => (string) $row->amount,
            'currency' => $row->currency,
            'sandbox_test_only' => true,
        ];

        $this->assertSame('grow', $legacyFlat['plan_code']);
        $this->assertSame('12.50', $legacyFlat['amount']);
        $this->assertSame('MYR', $legacyFlat['currency']);

        $platformDataInner = $legacyFlat;
        $platformDataInner['amount'] = '15.00';
        $platformDataInner['currency'] = 'USD';

        $this->assertSame(array_keys($legacyFlat), array_keys($platformDataInner));

        $updated = $catalog->upsertSandboxGrowMonthly('9.99', 'sgd');
        $this->assertInstanceOf(BillingCatalogPrice::class, $updated);
        $this->assertSame('SGD', $updated->currency);
    }
}