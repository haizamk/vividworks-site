<?php

return [

    'default_provider' => env('BILLING_DEFAULT_PROVIDER', 'paypal_sandbox'),

    /**
     * Operator catalog (staff SPA). plan_code is billing SKU; marketing_id maps to pricing.ts card ids.
     * Elite is excluded — custom per project (see marketing_elite).
     */
    'operator_plan_catalog' => [
        [
            'plan_code' => 'starter',
            'display_name' => 'Starter',
            'marketing_id' => 'free',
            'sort_order' => 5,
            'is_free' => true,
        ],
        [
            'plan_code' => 'grow',
            'display_name' => 'Grow',
            'marketing_id' => 'starter',
            'sort_order' => 10,
        ],
        [
            'plan_code' => 'pro',
            'display_name' => 'Pro',
            'marketing_id' => 'professional',
            'sort_order' => 20,
        ],
    ],

    'marketing_elite' => [
        'marketing_id' => 'business',
        'display_name' => 'Elite',
        'price_label' => 'Custom — harga mengikut projek',
        'summary' => 'Elite ialah pakej berperingkat mengikut skop projek. Harga tidak disenaraikan dalam katalog; hubungi kami untuk sebut harga.',
    ],

    'operator_catalog_currency_live' => 'MYR',

    /**
     * Seed / display fallback for operator catalog (MYR). Staff edits persist in billing_catalog_prices.
     */
    'operator_plan_default_prices' => [
        'live' => [
            'grow' => [
                'monthly' => '49.90',
                'yearly' => '490.00',
                'two_years' => '900.00',
                'three_years' => '1500.00',
            ],
            'pro' => [
                'monthly' => '99.90',
                'yearly' => '999.00',
                'two_years' => '1800.00',
                'three_years' => '2500.00',
            ],
        ],
        'sandbox' => [
            'grow' => [
                'monthly' => '49.90',
                'yearly' => '490.00',
                'two_years' => '900.00',
                'three_years' => '1500.00',
            ],
            'pro' => [
                'monthly' => '99.90',
                'yearly' => '999.00',
                'two_years' => '1800.00',
                'three_years' => '2500.00',
            ],
        ],
    ],

    'consent' => [
        'grow_monthly_text_version' => env('BILLING_CONSENT_GROW_MONTHLY_VERSION', '2026-12-15-m3-v1'),
        'grow_monthly_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan Grow melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan sehingga anda membatalkan langganan dalam akaun PayPal anda. Ini ialah harga ujian sandbox, bukan harga komersial akhir.
TEXT,
        'grow_monthly_live_text_version' => env('BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION', '2026-12-18-m3-live-v1'),
        'grow_monthly_live_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan Grow melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan mengikut harga yang dipaparkan sehingga anda membatalkan langganan dalam akaun PayPal anda.
TEXT,
        'pro_monthly_text_version' => env('BILLING_CONSENT_PRO_MONTHLY_VERSION', '2026-12-30-pro-sandbox-v1'),
        'pro_monthly_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan GOSME Suite (Pro) melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan sehingga anda membatalkan langganan dalam akaun PayPal anda. Ini ialah harga ujian sandbox, bukan harga komersial akhir.
TEXT,
        'pro_monthly_live_text_version' => env('BILLING_CONSENT_PRO_MONTHLY_LIVE_VERSION', '2026-12-30-pro-live-v1'),
        'pro_monthly_live_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan GOSME Suite (Pro) melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan mengikut harga yang dipaparkan sehingga anda membatalkan langganan dalam akaun PayPal anda. Anda menerima akses penuh kepada semua modul GOSME Suite selepas pengesahan pembayaran.
TEXT,
        'suite_slot_monthly_text_version' => env('BILLING_CONSENT_SUITE_SLOT_MONTHLY_VERSION', '2026-12-30-suite-slot-sandbox-v1'),
        'suite_slot_monthly_text' => <<<'TEXT'
Anda bersetuju kepada langganan add-on bulanan Slot Sistem Aktif GOSME Suite melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan mengikut bilangan slot yang dipilih sehingga anda membatalkan add-on dalam akaun PayPal anda. Ini ialah harga ujian sandbox.
TEXT,
        'suite_slot_monthly_live_text_version' => env('BILLING_CONSENT_SUITE_SLOT_MONTHLY_LIVE_VERSION', '2026-12-30-suite-slot-live-v1'),
        'suite_slot_monthly_live_text' => <<<'TEXT'
Anda bersetuju kepada langganan add-on bulanan Slot Sistem Aktif GOSME Suite melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan mengikut bilangan slot yang dipilih (RM29.00/slot/bulan) sehingga anda membatalkan add-on dalam akaun PayPal anda. Langganan utama GOSME Suite (Pro) anda tidak terjejas.
TEXT,
        'suite_slot_yearly_text_version' => env('BILLING_CONSENT_SUITE_SLOT_YEARLY_VERSION', '2026-12-30-suite-slot-yearly-v1'),
        'suite_slot_yearly_text' => <<<'TEXT'
Saya bersetuju dengan bayaran lumpsum tahunan untuk add-on Slot Sistem Aktif GOSME Suite (RM240.00/slot/tahun — bersamaan RM20.00/bulan) melalui PayPal selama 12 bulan. Langganan utama GOSME Suite (Pro) saya tidak terjejas.
TEXT,
    ],

    'sandbox_test_catalog' => [
        'grow_monthly' => [
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_SANDBOX_GROW_MONTHLY_AMOUNT', '1.00'),
            'currency' => env('BILLING_SANDBOX_GROW_MONTHLY_CURRENCY', 'USD'),
        ],
        'pro_monthly' => [
            'plan_code' => 'pro',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_SANDBOX_PRO_MONTHLY_AMOUNT', '99.90'),
            'currency' => env('BILLING_SANDBOX_PRO_MONTHLY_CURRENCY', 'MYR'),
        ],
        'suite_slot_monthly' => [
            'plan_code' => 'suite_slot',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_SANDBOX_SUITE_SLOT_MONTHLY_AMOUNT', '29.00'),
            'currency' => env('BILLING_SANDBOX_SUITE_SLOT_MONTHLY_CURRENCY', 'MYR'),
        ],
    ],

    'live_catalog' => [
        'grow_monthly' => [
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_LIVE_GROW_MONTHLY_AMOUNT', '49.90'),
            'currency' => env('BILLING_LIVE_GROW_MONTHLY_CURRENCY', 'MYR'),
        ],
        'pro_monthly' => [
            'plan_code' => 'pro',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_LIVE_PRO_MONTHLY_AMOUNT', '99.90'),
            'currency' => env('BILLING_LIVE_PRO_MONTHLY_CURRENCY', 'MYR'),
        ],
        'suite_slot_monthly' => [
            'plan_code' => 'suite_slot',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_LIVE_SUITE_SLOT_MONTHLY_AMOUNT', '29.00'),
            'currency' => env('BILLING_LIVE_SUITE_SLOT_MONTHLY_CURRENCY', 'MYR'),
        ],
    ],

    'paypal_sandbox' => [
        'api_base' => rtrim((string) env('PAYPAL_SANDBOX_API_BASE', 'https://api-m.sandbox.paypal.com'), '/'),
        'client_id' => env('PAYPAL_SANDBOX_CLIENT_ID', ''),
        'client_secret' => env('PAYPAL_SANDBOX_CLIENT_SECRET', ''),
        'webhook_id' => env('PAYPAL_SANDBOX_WEBHOOK_ID', ''),
        'plan_grow_monthly_id' => env('PAYPAL_SANDBOX_PLAN_GROW_MONTHLY_ID', ''),
        'plan_pro_monthly_id' => env('PAYPAL_SANDBOX_PLAN_PRO_MONTHLY_ID', ''),
        'plan_suite_slot_monthly_id' => env('PAYPAL_SANDBOX_PLAN_SUITE_SLOT_MONTHLY_ID', ''),
        'return_url' => env('BILLING_PAYPAL_RETURN_URL', ''),
        'cancel_url' => env('BILLING_PAYPAL_CANCEL_URL', ''),
    ],

    'paypal_live' => [
        'api_base' => rtrim((string) env('PAYPAL_LIVE_API_BASE', 'https://api-m.paypal.com'), '/'),
        'client_id' => env('PAYPAL_LIVE_CLIENT_ID', ''),
        'client_secret' => env('PAYPAL_LIVE_CLIENT_SECRET', ''),
        'webhook_id' => env('PAYPAL_LIVE_WEBHOOK_ID', ''),
        'plan_grow_monthly_id' => env('PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID', ''),
        'plan_pro_monthly_id' => env('PAYPAL_LIVE_PLAN_PRO_MONTHLY_ID', ''),
        'plan_suite_slot_monthly_id' => env('PAYPAL_LIVE_PLAN_SUITE_SLOT_MONTHLY_ID', ''),
        'return_url' => env('BILLING_PAYPAL_RETURN_URL', ''),
        'cancel_url' => env('BILLING_PAYPAL_CANCEL_URL', ''),
    ],

];