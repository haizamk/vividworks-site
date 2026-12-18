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
        BillingPlan::query()->create(['plan_code' => 'grow', 'display_name' => 'Grow', 'sort_order' => 10]);
        BillingCatalogPrice::create([
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => '49.00',
            'currency' => 'MYR',
            'sandbox_test_only' => false,
        ]);

        $response = $this->getJson('/api/public/marketing-pricing');
        $response->assertOk()
            ->assertJsonPath('data.elite.custom', true)
            ->assertJsonPath('data.plans.0.plan_code', 'starter')
            ->assertJsonPath('data.plans.1.prices.monthly', '49.00');

        $codes = collect($response->json('data.plans'))->pluck('plan_code')->all();
        $this->assertSame(['starter', 'grow', 'pro'], $codes);
        $this->assertStringContainsString('Custom', (string) $response->json('data.elite.price_label'));
    }
}