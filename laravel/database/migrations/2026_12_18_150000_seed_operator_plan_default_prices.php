<?php

use App\Models\BillingCatalogPrice;
use App\Models\BillingPlan;
use App\Support\Billing\BillingCatalogIntervals;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        $definitions = config('billing.operator_plan_catalog', []);
        if (! is_array($definitions)) {
            return;
        }

        foreach ($definitions as $def) {
            if (! is_array($def)) {
                continue;
            }
            $code = (string) ($def['plan_code'] ?? '');
            if ($code === '') {
                continue;
            }
            BillingPlan::query()->updateOrCreate(
                ['plan_code' => $code],
                [
                    'display_name' => (string) ($def['display_name'] ?? $code),
                    'sort_order' => (int) ($def['sort_order'] ?? 0),
                ],
            );
        }

        $currency = (string) config('billing.operator_catalog_currency_live', 'MYR');
        foreach (['live' => false, 'sandbox' => true] as $scope => $sandboxOnly) {
            $byPlan = config('billing.operator_plan_default_prices.'.$scope, []);
            if (! is_array($byPlan)) {
                continue;
            }
            foreach ($byPlan as $planCode => $prices) {
                if (! is_string($planCode) || ! is_array($prices)) {
                    continue;
                }
                foreach ($prices as $priceKey => $amount) {
                    if (! is_string($priceKey) || $amount === null || $amount === '') {
                        continue;
                    }
                    $sku = BillingCatalogIntervals::skuForPriceKey($priceKey);
                    if ($sku === null) {
                        continue;
                    }
                    [$unit, $count] = $sku;
                    BillingCatalogPrice::query()->updateOrCreate(
                        [
                            'plan_code' => $planCode,
                            'interval_unit' => $unit,
                            'interval_count' => $count,
                            'sandbox_test_only' => $sandboxOnly,
                        ],
                        [
                            'amount' => (string) $amount,
                            'currency' => $currency,
                        ],
                    );
                }
            }
        }
    }

    public function down(): void
    {
        // Leave operator-edited prices intact on rollback.
    }
};