<?php

$gb = 1024 * 1024 * 1024;

return [

    'enabled' => (bool) env('GDH_ENABLED', false),

    'driver' => (string) env('GDH_CLUSTER_DRIVER', 'pgsql'),

    'usage_poll_enabled' => (bool) env('GDH_USAGE_POLL_ENABLED', false),

    'timezone' => 'Asia/Kuala_Lumpur',

    'soft_warn_percent' => (int) env('GDH_SOFT_WARN_PERCENT', 80),

    'critical_warn_percent' => (int) env('GDH_CRITICAL_WARN_PERCENT', 95),

    'grace_hours' => (int) env('GDH_GRACE_HOURS', 48),

    'default_pgbouncer_tx_port' => 6432,

    'default_pgbouncer_session_port' => 6433,

    'plan_defaults' => [
        'starter' => [
            'max_databases' => 0,
            'max_storage_bytes' => 0,
            'max_connections_per_db' => 0,
            'allow_external_access' => false,
        ],
        'free' => [
            'max_databases' => 0,
            'max_storage_bytes' => 0,
            'max_connections_per_db' => 0,
            'allow_external_access' => false,
        ],
        'grow' => [
            'max_databases' => 5,
            'max_storage_bytes' => 2 * $gb,
            'max_connections_per_db' => 10,
            'allow_external_access' => true,
        ],
        'pro' => [
            'max_databases' => 10,
            'max_storage_bytes' => 10 * $gb,
            'max_connections_per_db' => 20,
            'allow_external_access' => true,
        ],
        'elite' => [
            'max_databases' => 25,
            'max_storage_bytes' => 25 * $gb,
            'max_connections_per_db' => 30,
            'allow_external_access' => true,
        ],
    ],

];
