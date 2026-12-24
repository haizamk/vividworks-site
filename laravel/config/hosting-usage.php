<?php

$mb = 1024 * 1024;
$gb = 1024 * 1024 * 1024;

return [
    /*
     * Production scheduler guard (GOSME-D2-OD-01 / OD-02).
     * Keep false until separate deployment approval enables scheduled jobs.
     */
    'scheduler_enabled' => (bool) env('HOSTING_USAGE_SCHEDULER_ENABLED', false),

    /*
     * Observe-only enforcement guard.
     * Keep false until disk/bandwidth metering has been verified in staging.
     */
    'enforcement_enabled' => (bool) env('HOSTING_USAGE_ENFORCEMENT_ENABLED', false),

    /*
     * Master toggle for the Bandwidth Collector (GOSME-D2-OD-02).
     * Must remain false until owner approves collector activation.
     */
    'bandwidth_enabled' => (bool) env('HOSTING_USAGE_BANDWIDTH_ENABLED', false),

    /*
     * Authoritative bandwidth source: 'none' | 'cloudflare_graphql'.
     * Single source only to avoid double-counting.
     */
    'bandwidth_source' => (string) env('HOSTING_USAGE_BANDWIDTH_SOURCE', 'none'),

    /*
     * Customer publishing parent host & staging slug prefix excluded from production quotas.
     */
    'parent_host' => (string) env('HOSTING_USAGE_PARENT_HOST', 'gosme.my'),
    'staging_slug_prefix' => (string) env('SITE_PUBLISH_SLUG_PREFIX', 'demo-'),

    /*
     * GOSME-D2-OD-01 uniform monthly reset cycle across all plans.
     * Final sync runs on the 1st at 00:15 MYT (OD-02-04); new period still starts at 00:00 MYT.
     */
    'reset_timezone' => 'Asia/Kuala_Lumpur',
    'reset_day' => 1,

    /*
     * Cloudflare GraphQL Analytics configuration (OD-02-01 / OD-02-02).
     * Token MUST be read-only (Zone:Analytics:Read) scoped to gosme.my only,
     * provided exclusively via environment secret — never hardcoded or logged.
     */
    'cloudflare' => [
        'api_token' => (string) env('CLOUDFLARE_API_TOKEN', ''),
        'zone_id' => (string) env('CLOUDFLARE_ZONE_ID', ''),
        'graphql_endpoint' => (string) env('CLOUDFLARE_GRAPHQL_ENDPOINT', 'https://api.cloudflare.com/client/v4/graphql'),
        'timeout_seconds' => (int) env('CLOUDFLARE_GRAPHQL_TIMEOUT_SECONDS', 20),
        'max_retries' => (int) env('CLOUDFLARE_GRAPHQL_MAX_RETRIES', 2),
        'query_limit' => (int) env('CLOUDFLARE_GRAPHQL_QUERY_LIMIT', 10000),
    ],

    /*
     * Approved product reference quotas (fallback if billing_plans columns are null/unseeded).
     * NOTE: null means Custom / unset — NOT unlimited.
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
