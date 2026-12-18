<?php

namespace Tests\Feature;

use App\Models\BillingCatalogPrice;
use App\Models\BillingPlan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicMarketingPricingTest extends TestCase
{
    use RefreshDatabase;

    public function test_marketing_pricing_lists_starter_grow_pro_and_custom_elite(): void
    {
        BillingCatalogPrice::query()->updateOrCreate(
            [
                'plan_code' => 'grow',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'sandbox_test_only' => false,
            ],
            [
                'amount' => '49.90',
                'currency' => 'MYR',
            ],
        );

        $response = $this->getJson('/api/public/marketing-pricing');
        $response->assertOk()
            ->assertJsonPath('data.elite.custom', true)
            ->assertJsonPath('data.plans.0.plan_code', 'starter')
            ->assertJsonPath('data.plans.1.prices.monthly', '49.90');

        $codes = collect($response->json('data.plans'))->pluck('plan_code')->all();
        $this->assertSame(['starter', 'grow', 'pro'], $codes);
        $this->assertStringContainsString('Custom', (string) $response->json('data.elite.price_label'));
    }

    public function test_marketing_pricing_seeded_default_prices_for_grow_and_pro(): void
    {
        $response = $this->getJson('/api/public/marketing-pricing');
        $response->assertOk()
            ->assertJsonPath('data.plans.1.prices.monthly', '49.90')
            ->assertJsonPath('data.plans.1.prices.yearly', '490.00')
            ->assertJsonPath('data.plans.1.prices.two_years', '900.00')
            ->assertJsonPath('data.plans.1.prices.three_years', '1500.00')
            ->assertJsonPath('data.plans.2.prices.monthly', '99.90')
            ->assertJsonPath('data.plans.2.prices.yearly', '999.00')
            ->assertJsonPath('data.plans.2.prices.two_years', '1800.00')
            ->assertJsonPath('data.plans.2.prices.three_years', '2500.00');
    }
}