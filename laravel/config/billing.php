<?php

return [

    'default_provider' => env('BILLING_DEFAULT_PROVIDER', 'paypal_sandbox'),

    /** Platform staff catalog UI — subscription plan codes (not marketing contact-form ids). */
    'operator_plan_catalog' => [
        ['plan_code' => 'grow', 'display_name' => 'Grow', 'sort_order' => 10],
        ['plan_code' => 'pro', 'display_name' => 'Pro', 'sort_order' => 20],
        ['plan_code' => 'elite', 'display_name' => 'Elite', 'sort_order' => 30],
    ],

    'operator_catalog_currency_live' => 'MYR',

    'consent' => [
        'grow_monthly_text_version' => env('BILLING_CONSENT_GROW_MONTHLY_VERSION', '2026-12-15-m3-v1'),
        'grow_monthly_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan Grow melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan sehingga anda membatalkan langganan dalam akaun PayPal anda. Ini ialah harga ujian sandbox, bukan harga komersial akhir.
TEXT,
        'grow_monthly_live_text_version' => env('BILLING_CONSENT_GROW_MONTHLY_LIVE_VERSION', '2026-12-18-m3-live-v1'),
        'grow_monthly_live_text' => <<<'TEXT'
Anda bersetuju kepada langganan berulang bulanan Grow melalui PayPal. Jumlah akan dicaj secara automatik setiap bulan mengikut harga yang dipaparkan sehingga anda membatalkan langganan dalam akaun PayPal anda.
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
    ],

    'live_catalog' => [
        'grow_monthly' => [
            'plan_code' => 'grow',
            'interval_unit' => 'MONTH',
            'interval_count' => 1,
            'amount' => env('BILLING_LIVE_GROW_MONTHLY_AMOUNT', ''),
            'currency' => env('BILLING_LIVE_GROW_MONTHLY_CURRENCY', 'MYR'),
        ],
    ],

    'paypal_sandbox' => [
        'api_base' => rtrim((string) env('PAYPAL_SANDBOX_API_BASE', 'https://api-m.sandbox.paypal.com'), '/'),
        'client_id' => env('PAYPAL_SANDBOX_CLIENT_ID', ''),
        'client_secret' => env('PAYPAL_SANDBOX_CLIENT_SECRET', ''),
        'webhook_id' => env('PAYPAL_SANDBOX_WEBHOOK_ID', ''),
        'plan_grow_monthly_id' => env('PAYPAL_SANDBOX_PLAN_GROW_MONTHLY_ID', ''),
        'return_url' => env('BILLING_PAYPAL_RETURN_URL', ''),
        'cancel_url' => env('BILLING_PAYPAL_CANCEL_URL', ''),
    ],

    'paypal_live' => [
        'api_base' => rtrim((string) env('PAYPAL_LIVE_API_BASE', 'https://api-m.paypal.com'), '/'),
        'client_id' => env('PAYPAL_LIVE_CLIENT_ID', ''),
        'client_secret' => env('PAYPAL_LIVE_CLIENT_SECRET', ''),
        'webhook_id' => env('PAYPAL_LIVE_WEBHOOK_ID', ''),
        'plan_grow_monthly_id' => env('PAYPAL_LIVE_PLAN_GROW_MONTHLY_ID', ''),
        'return_url' => env('BILLING_PAYPAL_RETURN_URL', ''),
        'cancel_url' => env('BILLING_PAYPAL_CANCEL_URL', ''),
    ],

];