<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Marketing at FRONTEND_URL calls identity endpoints on the Laravel API host.
    | Other /api routes remain same-origin or server-to-server unless extended.
    |
    */

    'paths' => [
        'api/forgot-password',
        'api/reset-password',
    ],

    'allowed_methods' => ['POST', 'OPTIONS'],

    'allowed_origins' => array_values(array_filter(array_unique([
        env('FRONTEND_URL'),
        // Staging API often omits FRONTEND_URL in Coolify; preview marketing still calls identity routes.
        env('APP_ENV') === 'staging' ? 'https://preview.vividworks.my' : null,
    ]))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type', 'Accept'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
