<?php
// pragma: allowlist secret

use App\Support\TrustedProxyConfig;

return [

    // Authenticated platform staff API requests per minute per staff user/IP (0 = unlimited).
    'api_requests_per_minute' => (int) env('PLATFORM_STAFF_API_REQUESTS_PER_MINUTE', 60),

    // Unauthenticated platform staff login attempts per minute per IP (0 = unlimited).
    'login_requests_per_minute' => (int) env('PLATFORM_STAFF_LOGIN_REQUESTS_PER_MINUTE', 6),

    // Platform staff Sanctum token TTL in minutes (default 720 = 12 hours; 0 = no expiry).
    'token_ttl_minutes' => (int) env('PLATFORM_STAFF_TOKEN_TTL_MINUTES', 720),

    // Verified trusted reverse proxy IPs/CIDRs (wildcards rejected).
    'trusted_proxies' => TrustedProxyConfig::resolve(env('TRUSTED_PROXIES')),

    // Keep disabled in testing by default; rate-limit tests toggle explicitly.
    'enforce_rate_limits_in_testing' => false,

    'admin' => [
        'enabled' => filter_var(
            env('PLATFORM_ADMIN_ENABLED', false),
            FILTER_VALIDATE_BOOL,
            FILTER_NULL_ON_FAILURE
        ) ?? false,
    ],

];
