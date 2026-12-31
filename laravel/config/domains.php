<?php

return [
    'target_ip' => env('GOSME_CUSTOM_DOMAIN_TARGET_IP', '51.79.170.224'),
    'target_cname' => env('GOSME_CUSTOM_DOMAIN_TARGET_CNAME', 'custom.gosme.my'),
    'max_custom_domains_by_plan' => [
        'starter' => 0,
        'free' => 0,
        'grow' => 3,
        'pro' => 10,
        'professional' => 10,
        'elite' => 50,
        'business' => 50,
    ],
    'max_subdomains_by_plan' => [
        'starter' => 1,
        'free' => 1,
        'grow' => 3,
        'pro' => 10,
        'professional' => 10,
        'elite' => 50,
        'business' => 50,
    ],
];
