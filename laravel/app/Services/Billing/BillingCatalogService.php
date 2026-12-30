<?php
// pragma: allowlist secret

namespace App\Services\Billing;

use App\Models\BillingCatalogPrice;
use App\Models\BillingPlan;
use App\Support\Billing\BillingCatalogIntervals;
use Illuminate\Support\Str;

final class BillingCatalogService
{
    /**
     * @return array{
     *   plan_code: string,
     *   interval_unit: string,
     *   interval_count: int,
     *   amount: string,
     *   currency: string,
     *   catalog_row_id: string|null
     * }
     */
    public function sandboxGrowMonthlyPrice(): array
    {
        $row = BillingCatalogPrice::query()
            ->where('plan_code', 'grow')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', true)
            ->first();

        if ($row !== null) {
            return [
                'plan_code' => 'grow',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'catalog_row_id' => $row->id,
            ];
        }

        $cfg = config('billing.sandbox_test_catalog.grow_monthly');

        return [
            'plan_code' => (string) ($cfg['plan_code'] ?? 'grow'),
            'interval_unit' => (string) ($cfg['interval_unit'] ?? 'MONTH'),
            'interval_count' => (int) ($cfg['interval_count'] ?? 1),
            'amount' => (string) ($cfg['amount'] ?? '1.00'),
            'currency' => (string) ($cfg['currency'] ?? 'USD'),
            'catalog_row_id' => null,
        ];
    }

    /**
     * @return array{
     *   plan_code: string,
     *   interval_unit: string,
     *   interval_count: int,
     *   amount: string,
     *   currency: string,
     *   catalog_row_id: string|null
     * }
     */
    public function liveGrowMonthlyPrice(): array
    {
        $row = BillingCatalogPrice::query()
            ->where('plan_code', 'grow')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', false)
            ->first();

        if ($row !== null) {
            return [
                'plan_code' => 'grow',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'catalog_row_id' => $row->id,
            ];
        }

        $cfg = config('billing.live_catalog.grow_monthly');
        $amount = (string) ($cfg['amount'] ?? '');

        return [
            'plan_code' => (string) ($cfg['plan_code'] ?? 'grow'),
            'interval_unit' => (string) ($cfg['interval_unit'] ?? 'MONTH'),
            'interval_count' => (int) ($cfg['interval_count'] ?? 1),
            'amount' => $amount,
            'currency' => (string) ($cfg['currency'] ?? 'MYR'),
            'catalog_row_id' => null,
        ];
    }

    /**
     * @return array{
     *   plan_code: string,
     *   interval_unit: string,
     *   interval_count: int,
     *   amount: string,
     *   currency: string,
     *   catalog_row_id: string|null
     * }
     */
    public function sandboxProMonthlyPrice(): array
    {
        $row = BillingCatalogPrice::query()
            ->where('plan_code', 'pro')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', true)
            ->first();

        if ($row !== null) {
            return [
                'plan_code' => 'pro',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'catalog_row_id' => $row->id,
            ];
        }

        $cfg = config('billing.sandbox_test_catalog.pro_monthly');

        return [
            'plan_code' => (string) ($cfg['plan_code'] ?? 'pro'),
            'interval_unit' => (string) ($cfg['interval_unit'] ?? 'MONTH'),
            'interval_count' => (int) ($cfg['interval_count'] ?? 1),
            'amount' => (string) ($cfg['amount'] ?? '99.90'),
            'currency' => (string) ($cfg['currency'] ?? 'MYR'),
            'catalog_row_id' => null,
        ];
    }

    /**
     * @return array{
     *   plan_code: string,
     *   interval_unit: string,
     *   interval_count: int,
     *   amount: string,
     *   currency: string,
     *   catalog_row_id: string|null
     * }
     */
    public function liveProMonthlyPrice(): array
    {
        $row = BillingCatalogPrice::query()
            ->where('plan_code', 'pro')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', false)
            ->first();

        if ($row !== null) {
            return [
                'plan_code' => 'pro',
                'interval_unit' => 'MONTH',
                'interval_count' => 1,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'catalog_row_id' => $row->id,
            ];
        }

        $cfg = config('billing.live_catalog.pro_monthly');
        $amount = (string) ($cfg['amount'] ?? '99.90');

        return [
            'plan_code' => (string) ($cfg['plan_code'] ?? 'pro'),
            'interval_unit' => (string) ($cfg['interval_unit'] ?? 'MONTH'),
            'interval_count' => (int) ($cfg['interval_count'] ?? 1),
            'amount' => $amount,
            'currency' => (string) ($cfg['currency'] ?? 'MYR'),
            'catalog_row_id' => null,
        ];
    }

    public function upsertLiveGrowMonthly(string $amount, string $currency): BillingCatalogPrice
    {
        $existing = BillingCatalogPrice::query()
            ->where('plan_code', 'grow')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', false)
            ->first();

        if ($existing !== null) {
            $existing->update([
                'amount' => $amount,
                'currency' => Str::upper($currency),
            ]);

            return $existing->fresh() ?? $existing;
        }

        return BillingCatalogPrice::create([
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => $amount,
            'currency' => Str::upper($currency),
            'sandbox_test_only' => false,
        ]);
    }

    public function upsertSandboxGrowMonthly(string $amount, string $currency): BillingCatalogPrice
    {
        $existing = BillingCatalogPrice::query()
            ->where('plan_code', 'grow')
            ->where('interval_unit', 'MONTH')
            ->where('interval_count', 1)
            ->where('sandbox_test_only', true)
            ->first();

        if ($existing !== null) {
            $existing->update([
                'amount' => $amount,
                'currency' => Str::upper($currency),
            ]);

            return $existing->fresh() ?? $existing;
        }

        return BillingCatalogPrice::create([
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => $amount,
            'currency' => Str::upper($currency),
            'sandbox_test_only' => true,
        ]);
    }

    public function upsertCatalogPrice(
        string $planCode,
        string $intervalUnit,
        int $intervalCount,
        string $amount,
        string $currency,
        bool $sandboxTestOnly,
    ): BillingCatalogPrice {
        $existing = BillingCatalogPrice::query()
            ->where('plan_code', $planCode)
            ->where('interval_unit', $intervalUnit)
            ->where('interval_count', $intervalCount)
            ->where('sandbox_test_only', $sandboxTestOnly)
            ->first();

        if ($existing !== null) {
            $existing->update([
                'amount' => $amount,
                'currency' => Str::upper($currency),
            ]);

            return $existing->fresh() ?? $existing;
        }

        return BillingCatalogPrice::create([
            'plan_code' => $planCode,
            'interval_unit' => $intervalUnit,
            'interval_count' => $intervalCount,
            'amount' => $amount,
            'currency' => Str::upper($currency),
            'sandbox_test_only' => $sandboxTestOnly,
        ]);
    }

    /**
     * @return list<array{
     *   plan_code: string,
     *   display_name: string,
     *   currency: string,
     *   prices: array<string, string|null>
     * }>
     */
    public function listOperatorPlanCatalog(bool $sandboxTestOnly): array
    {
        $currency = $sandboxTestOnly
            ? 'MYR'
            : (string) config('billing.operator_catalog_currency_live', 'MYR');

        $definitions = config('billing.operator_plan_catalog', []);
        if (! is_array($definitions)) {
            $definitions = [];
        }

        $nameByCode = BillingPlan::query()->pluck('display_name', 'plan_code');

        $rows = BillingCatalogPrice::query()
            ->where('sandbox_test_only', $sandboxTestOnly)
            ->get();

        /** @var array<string, array<string, string>> $amountsByPlan */
        $amountsByPlan = [];
        foreach ($rows as $row) {
            foreach (BillingCatalogIntervals::PRICE_KEYS as $priceKey => [$unit, $count]) {
                if ($row->interval_unit === $unit && (int) $row->interval_count === $count) {
                    $amountsByPlan[$row->plan_code][$priceKey] = (string) $row->amount;
                    if ($row->currency !== '') {
                        // use first row currency per catalog scope
                    }
                }
            }
        }

        $out = [];
        foreach ($definitions as $def) {
            if (! is_array($def)) {
                continue;
            }
            $code = (string) ($def['plan_code'] ?? '');
            if ($code === '') {
                continue;
            }
            $display = (string) ($nameByCode[$code] ?? $def['display_name'] ?? $code);
            $prices = [];
            foreach (BillingCatalogIntervals::priceKeys() as $key) {
                $prices[$key] = $amountsByPlan[$code][$key]
                    ?? $this->defaultOperatorPlanPrice($code, $key, $sandboxTestOnly);
            }
            $out[] = [
                'plan_code' => $code,
                'display_name' => $display,
                'currency' => $currency,
                'prices' => $prices,
            ];
        }

        usort($out, function (array $a, array $b) use ($definitions): int {
            $order = [];
            foreach ($definitions as $def) {
                if (is_array($def) && isset($def['plan_code'])) {
                    $order[(string) $def['plan_code']] = (int) ($def['sort_order'] ?? 0);
                }
            }

            return ($order[$a['plan_code']] ?? 0) <=> ($order[$b['plan_code']] ?? 0);
        });

        return $out;
    }

    /**
     * @param  array<string, string|null>  $prices
     */
    public function upsertOperatorPlanCatalog(
        string $planCode,
        string $displayName,
        array $prices,
        string $currency,
        bool $sandboxTestOnly,
    ): array {
        $allowed = collect(config('billing.operator_plan_catalog', []))
            ->pluck('plan_code')
            ->filter()
            ->all();
        if (! in_array($planCode, $allowed, true)) {
            abort(response()->json(['message' => 'Plan tidak disokong.'], 422));
        }

        BillingPlan::query()->updateOrCreate(
            ['plan_code' => $planCode],
            ['display_name' => $displayName],
        );

        $updatedKeys = [];
        foreach (BillingCatalogIntervals::priceKeys() as $priceKey) {
            if (! array_key_exists($priceKey, $prices)) {
                continue;
            }
            $raw = $prices[$priceKey];
            if ($raw === null || $raw === '') {
                BillingCatalogPrice::query()
                    ->where('plan_code', $planCode)
                    ->where('interval_unit', BillingCatalogIntervals::skuForPriceKey($priceKey)[0])
                    ->where('interval_count', BillingCatalogIntervals::skuForPriceKey($priceKey)[1])
                    ->where('sandbox_test_only', $sandboxTestOnly)
                    ->delete();

                continue;
            }
            [$unit, $count] = BillingCatalogIntervals::skuForPriceKey($priceKey);
            $this->upsertCatalogPrice($planCode, $unit, $count, (string) $raw, $currency, $sandboxTestOnly);
            $updatedKeys[] = $priceKey;
        }

        return [
            'plan_code' => $planCode,
            'display_name' => $displayName,
            'currency' => $currency,
            'updated_price_keys' => $updatedKeys,
        ];
    }

    private function defaultOperatorPlanPrice(string $planCode, string $priceKey, bool $sandboxTestOnly): ?string
    {
        $scope = $sandboxTestOnly ? 'sandbox' : 'live';
        $catalog = config('billing.operator_plan_default_prices.'.$scope, []);
        if (! is_array($catalog)) {
            return null;
        }
        $plan = $catalog[$planCode] ?? null;
        if (! is_array($plan)) {
            return null;
        }
        $amount = $plan[$priceKey] ?? null;
        if ($amount === null || $amount === '') {
            return null;
        }

        return (string) $amount;
    }
}