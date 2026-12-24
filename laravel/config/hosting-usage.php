<?php

$mb = 1024 * 1024;
$gb = 1024 * 1024 * 1024;

return [
    /*
     * Production scheduler guard (GOSME-D2-OD-01).
     * Keep false until separate deployment approval enables scheduled jobs.
     */
    'scheduler_enabled' => (bool) env('HOSTING_USAGE_SCHEDULER_ENABLED', false),

    /*
     * Observe-only enforcement guard.
     * Keep false until disk metering has been verified in staging.
     */
    'enforcement_enabled' => (bool) env('HOSTING_USAGE_ENFORCEMENT_ENABLED', false),

    /*
     * Authoritative bandwidth source: 'none' | 'cloudflare' | 'origin'.
     * Single source only to avoid double-counting.
     */
    'bandwidth_source' => (string) env('HOSTING_USAGE_BANDWIDTH_SOURCE', 'none'),

    /*
     * GOSME-D2-OD-01 uniform monthly reset cycle across all plans.
     */
    'reset_timezone' => 'Asia/Kuala_Lumpur',
    'reset_day' => 1,

    /*
     * Approved product reference quotas (fallback if billing_plans columns are null/unseeded).
     */
    'plan_quotas' => [
        'starter' => [
            'disk_quota_bytes' => 500 * $mb,
            'bandwidth_quota_bytes' => 5 * $gb,
        ],
        'free' => [
            'disk_quota_bytes' => 500 * $mb,
            'bandwidth_quota_bytes' => 5 * $gb,
        ],
        'grow' => [
            'disk_quota_bytes' => 2 * $gb,
            'bandwidth_quota_bytes' => 50 * $gb,
        ],
        'pro' => [
            'disk_quota_bytes' => 10 * $gb,
            'bandwidth_quota_bytes' => 200 * $gb,
        ],
        'elite' => [
            'disk_quota_bytes' => null,
            'bandwidth_quota_bytes' => null,
        ],
    ],
];
