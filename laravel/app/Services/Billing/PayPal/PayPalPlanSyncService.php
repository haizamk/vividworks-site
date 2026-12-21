<?php

namespace App\Services\Billing\PayPal;

use App\Models\BillingCatalogPrice;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * Automatically creates a PayPal Product (if needed) and a new PayPal Billing Plan
 * whenever an admin updates a price in the operator catalog.
 */
final class PayPalPlanSyncService
{
    public function syncCatalogPrice(BillingCatalogPrice $price): BillingCatalogPrice
    {
        $configKey = $price->sandbox_test_only ? 'paypal_sandbox' : 'paypal_live';
        $http = new PayPalHttpClient($configKey);

        try {
            $productId = $this->resolveOrCreateProductId($http, $price);
            $planId = $this->createBillingPlan($http, $productId, $price);

            $price->forceFill([
                'paypal_product_id' => $productId,
                'paypal_plan_id' => $planId,
                'paypal_sync_status' => 'synced',
                'paypal_sync_error' => null,
                'paypal_synced_at' => Carbon::now()->utc(),
            ])->save();
        } catch (\Throwable $e) {
            $price->forceFill([
                'paypal_sync_status' => 'failed',
                'paypal_sync_error' => Str::limit($e->getMessage(), 500),
            ])->save();
        }

        return $price->fresh() ?? $price;
    }

    private function resolveOrCreateProductId(PayPalHttpClient $http, BillingCatalogPrice $price): string
    {
        if (is_string($price->paypal_product_id) && $price->paypal_product_id !== '') {
            return $price->paypal_product_id;
        }

        $existing = BillingCatalogPrice::query()
            ->where('plan_code', $price->plan_code)
            ->where('sandbox_test_only', $price->sandbox_test_only)
            ->whereNotNull('paypal_product_id')
            ->value('paypal_product_id');

        if (is_string($existing) && $existing !== '') {
            return $existing;
        }

        $displayName = 'GOSME '.Str::title($price->plan_code);
        $response = $http->request('POST', '/v1/catalogs/products', [
            'name' => $displayName,
            'description' => "Langganan {$displayName} (gosme.my)",
            'type' => 'SERVICE',
            'category' => 'SOFTWARE',
        ]);

        if (! in_array($response['status'], [200, 201], true) || ! is_array($response['json'])) {
            throw new \RuntimeException('PayPal product create failed (HTTP '.$response['status'].').');
        }

        $id = $response['json']['id'] ?? null;
        if (! is_string($id) || $id === '') {
            throw new \RuntimeException('PayPal product id missing.');
        }

        return $id;
    }

    private function createBillingPlan(PayPalHttpClient $http, string $productId, BillingCatalogPrice $price): string
    {
        $unit = strtoupper((string) $price->interval_unit);
        $count = max(1, (int) $price->interval_count);
        $currency = strtoupper((string) $price->currency);
        $amount = number_format((float) $price->amount, 2, '.', '');
        $planName = sprintf(
            'GOSME %s (%d %s) - %s %s',
            Str::title($price->plan_code),
            $count,
            strtolower($unit),
            $currency,
            $amount,
        );

        $response = $http->request('POST', '/v1/billing/plans', [
            'product_id' => $productId,
            'name' => $planName,
            'description' => "Auto-synced dari Admin GOSME ({$currency} {$amount}).",
            'status' => 'ACTIVE',
            'billing_cycles' => [
                [
                    'frequency' => [
                        'interval_unit' => $unit,
                        'interval_count' => $count,
                    ],
                    'tenure_type' => 'REGULAR',
                    'sequence' => 1,
                    'total_cycles' => 0,
                    'pricing_scheme' => [
                        'fixed_price' => [
                            'value' => $amount,
                            'currency_code' => $currency,
                        ],
                    ],
                ],
            ],
            'payment_preferences' => [
                'auto_bill_outstanding' => true,
                'setup_fee_failure_action' => 'CONTINUE',
                'payment_failure_threshold' => 3,
            ],
        ]);

        if (! in_array($response['status'], [200, 201], true) || ! is_array($response['json'])) {
            throw new \RuntimeException('PayPal billing plan create failed (HTTP '.$response['status'].').');
        }

        $id = $response['json']['id'] ?? null;
        if (! is_string($id) || $id === '') {
            throw new \RuntimeException('PayPal billing plan id missing.');
        }

        return $id;
    }
}
