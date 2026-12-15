<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Browser clients on FRONTEND_URL, marketing preview, and SaaS app-staging
    | call identity and onboarding endpoints on the Laravel API host.
    |
    */

    'paths' => [
        'api/register',
        'api/login',
        'api/logout',
        'api/email/verification-notification',
        'api/onboarding',
        'api/email/verify/*',
        'api/forgot-password',
        'api/reset-password',
        // SPA-API-INTEGRATION-1: wizard, studio reload, design invoke
        'api/projects',
        'api/projects/*',
        'api/generations/*',
        'api/ai/design-generations',
        // GOSME M3: Grow Monthly sandbox checkout + post-webhook plan refresh (Studio).
        'api/tenant',
        'api/billing/grow-monthly/consent',
        'api/billing/grow-monthly/checkout',
    ],

    'allowed_methods' => ['GET', 'POST', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_unique([
        env('FRONTEND_URL'),
        // GOSME SaaS shell (OD-2) calling production API from gosme.my.
        env('APP_ENV') === 'production' ? 'https://gosme.my' : null,
        // Staging API often omits FRONTEND_URL in Coolify; fixed hosts for browser SPAs.
        env('APP_ENV') === 'staging' ? 'https://preview.vividworks.my' : null,
        env('APP_ENV') === 'staging' ? 'https://app-staging.vividworks.my' : null,
    ]))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type', 'Accept', 'Authorization'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
