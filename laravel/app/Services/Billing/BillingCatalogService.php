<?php
// pragma: allowlist secret

namespace App\Services\Billing;

use App\Models\BillingCatalogPrice;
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
}