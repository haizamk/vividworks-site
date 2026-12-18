<?php
// pragma: allowlist secret

return [

    // Platform staff API requests per minute per IP (0 = unlimited).
    'api_requests_per_minute' => (int) env('PLATFORM_STAFF_API_REQUESTS_PER_MINUTE', 6),

    'admin' => [
        'enabled' => filter_var(
            env('PLATFORM_ADMIN_ENABLED', false),
            FILTER_VALIDATE_BOOL,
            FILTER_NULL_ON_FAILURE
        ) ?? false,
    ],

];
