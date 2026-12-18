<?php

namespace App\Support\Billing;

final class BillingCatalogIntervals
{
    /** @var array<string, array{0: string, 1: int}> */
    public const PRICE_KEYS = [
        'monthly' => ['MONTH', 1],
        'yearly' => ['YEAR', 1],
        'two_years' => ['YEAR', 2],
        'three_years' => ['YEAR', 3],
    ];

    /**
     * @return array{0: string, 1: int}|null
     */
    public static function skuForPriceKey(string $priceKey): ?array
    {
        return self::PRICE_KEYS[$priceKey] ?? null;
    }

    /**
     * @return list<string>
     */
    public static function priceKeys(): array
    {
        return array_keys(self::PRICE_KEYS);
    }
}