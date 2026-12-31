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
        'api/public/marketing-pricing',
        'api/register',
        'api/login',
        'api/logout',
        'api/email/verification-notification',
        'api/onboarding',
        'api/email/verify/*',
        'api/forgot-password',
        'api/reset-password',
        // SPA-API-INTEGRATION-1: wizard, studio reload, design invoke
        'api/subdomains/check',
        'api/projects',
        'api/projects/*',
        'api/generations/*',
        'api/ai/design-generations',
        // GOSME M3: Grow Monthly sandbox checkout + post-webhook plan refresh (Studio).
        'api/tenant',
        'api/tenant/*',
        'api/billing/grow-monthly/consent',
        'api/billing/grow-monthly/checkout',
        'api/billing/pro-monthly/consent',
        'api/billing/pro-monthly/checkout',
        'api/billing/paypal/capture-order',
        'api/billing/suite-slot/consent',
        'api/billing/suite-slot/checkout',
        // Promotions banner (gosme.my) & support tickets (app.gosme.my)
        'api/public/promotions/active',
        'api/support/tickets',
        'api/support/tickets/*',
        'api/media-library',
        'api/media-library/*',
        // Dynamic AI routing (quota, image generation, job polling)
        'api/ai-routing/*',
        // Customer media uploads (Editor Media tab)
        'api/media/*',
        // GOSME Database Hosting (GDH)
        'api/databases',
        'api/databases/*',
        // GOSME Pro Business Modules / E-Commerce (Kedai Moden)
        'api/commerce',
        'api/commerce/*',
        'api/public/stores/*',
        // GOSME Suite — StayLoka Homestay & Chalet Booking
        'api/stayloka',
        'api/stayloka/*',
        'api/public/stayloka/*',
        // GOSME Suite — ServisLoka Aircond & Pembaikan
        'api/servisloka',
        'api/servisloka/*',
        'api/public/servisloka/*',
        // GOSME Suite — AutoPro Garage Car Service & Repair
        'api/autopro',
        'api/autopro/*',
        'api/public/autopro/*',
        // GOSME Suite Slot Sistem Aktif
        'api/suite/*',
        // GOSME Urus Domain (Sub Domain & Custom Domain)
        'api/domains',
        'api/domains/*',
    ],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_unique([
        env('FRONTEND_URL'),
        // GOSME Studio (app.gosme.my), GOSME Marketing (gosme.my), and Corporate (vividworks.my) on production API.
        env('APP_ENV') === 'production' ? 'https://app.gosme.my' : null,
        env('APP_ENV') === 'production' ? 'https://gosme.my' : null,
        env('APP_ENV') === 'production' ? 'https://vividworks.my' : null,
        // Staging API often omits FRONTEND_URL in Coolify; fixed hosts for browser SPAs.
        env('APP_ENV') === 'staging' ? 'https://preview.vividworks.my' : null,
        env('APP_ENV') === 'staging' ? 'https://app-staging.vividworks.my' : null,
    ]))),

    'allowed_origins_patterns' => array_values(array_filter([
        env('APP_ENV') === 'production' ? '#^https://[a-z0-9-]+\.gosme\.my$#' : null,
        env('APP_ENV') === 'staging' ? '#^https://[a-z0-9-]+\.vividworks\.my$#' : null,
    ])),

    'allowed_headers' => ['Content-Type', 'Accept', 'Authorization'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
