<?php

namespace App\Services\Marketing;

use App\Services\Billing\BillingCatalogService;

final class MarketingPricingCatalogService
{
    public function __construct(
        private readonly BillingCatalogService $billingCatalog,
    ) {}

    /**
     * @return array{
     *   currency: string,
     *   plans: list<array{
     *     plan_code: string,
     *     marketing_id: string,
     *     display_name: string,
     *     is_free: bool,
     *     prices: array<string, string|null>
     *   }>,
     *   elite: array{
     *     marketing_id: string,
     *     display_name: string,
     *     custom: bool,
     *     price_label: string,
     *     summary: string
     *   }
     * }
     */
    public function publicLiveCatalog(): array
    {
        $definitions = config('billing.operator_plan_catalog', []);
        if (! is_array($definitions)) {
            $definitions = [];
        }

        $metaByCode = [];
        foreach ($definitions as $def) {
            if (! is_array($def)) {
                continue;
            }
            $code = (string) ($def['plan_code'] ?? '');
            if ($code === '') {
                continue;
            }
            $metaByCode[$code] = $def;
        }

        $rows = $this->billingCatalog->listOperatorPlanCatalog(false);
        $plans = [];
        foreach ($rows as $row) {
            $code = $row['plan_code'];
            $meta = $metaByCode[$code] ?? [];
            $isFree = (bool) ($meta['is_free'] ?? false);
            $prices = $row['prices'];
            if ($isFree) {
                $prices['monthly'] = $prices['monthly'] ?? '0.00';
            }

            $plans[] = [
                'plan_code' => $code,
                'marketing_id' => (string) ($meta['marketing_id'] ?? $code),
                'display_name' => $row['display_name'],
                'is_free' => $isFree,
                'prices' => $prices,
            ];
        }

        /** @var array<string, mixed> $elite */
        $elite = config('billing.marketing_elite', []);

        return [
            'currency' => (string) ($rows[0]['currency'] ?? config('billing.operator_catalog_currency_live', 'MYR')),
            'plans' => $plans,
            'elite' => [
                'marketing_id' => (string) ($elite['marketing_id'] ?? 'business'),
                'display_name' => (string) ($elite['display_name'] ?? 'Elite'),
                'custom' => true,
                'price_label' => (string) ($elite['price_label'] ?? 'Custom — harga mengikut projek'),
                'summary' => (string) ($elite['summary'] ?? 'Harga dan skop ditentukan per projek. Hubungi kami.'),
            ],
        ];
    }
}