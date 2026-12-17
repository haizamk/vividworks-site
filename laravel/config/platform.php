<?php
// pragma: allowlist secret

return [

    'admin' => [ // pragma: allowlist secret
        'enabled' => (bool) env('PLATFORM_ADMIN_ENABLED', false), // pragma: allowlist secret
    ],

];
