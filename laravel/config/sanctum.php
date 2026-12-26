<?php
// pragma: allowlist secret

use Laravel\Sanctum\Sanctum;

return [

    'stateful' => explode(',', (string) env('SANCTUM_STATEFUL_DOMAINS', sprintf(
        '%s%s',
        'localhost,localhost:3000,127.0.0.1,127.0.0.1:8000,::1',
        Sanctum::currentApplicationUrlWithPort(),
    ))),

    'guard' => ['web'],

    /*
     * Global Sanctum expiration remains null by default so existing customer
     * and legacy tokens with expires_at = null are not retroactively invalidated.
     * Platform-admin tokens enforce a 12-hour TTL via per-token expires_at
     * (PLATFORM_STAFF_TOKEN_TTL_MINUTES, default 720).
     */
    'expiration' => env('SANCTUM_TOKEN_EXPIRATION') !== null && env('SANCTUM_TOKEN_EXPIRATION') !== ''
        ? (int) env('SANCTUM_TOKEN_EXPIRATION')
        : null,

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],

];
