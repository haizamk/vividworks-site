<?php
// pragma: allowlist secret

return [

    'admin' => [
        'enabled' => filter_var(
            env('PLATFORM_ADMIN_ENABLED', false),
            FILTER_VALIDATE_BOOL,
            FILTER_NULL_ON_FAILURE
        ) ?? false,
    ],

];
