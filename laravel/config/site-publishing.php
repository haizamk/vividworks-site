<?php

$stagingParent = env('SITE_PUBLISH_PARENT_HOST_STAGING', 'gosme.my');
$productionParent = env('SITE_PUBLISH_PARENT_HOST_PRODUCTION', 'gosme.my');

$defaultSlugPrefix = match (env('APP_ENV', 'production')) {
    'staging', 'local', 'testing' => 'demo-',
    default => '',
};

$defaultParent = match (env('APP_ENV', 'production')) {
    'staging', 'local', 'testing' => $stagingParent,
    default => $productionParent,
};

$sharedReservedPath = dirname(__DIR__, 2).'/shared/reserved-subdomains.json';
$fallbackReservedSlugs = [
    'account',
    'admin',
    'api',
    'app',
    'auth',
    'billing',
    'callback',
    'cdn',
    'coolify',
    'dashboard',
    'db',
    'dialysis',
    'gosme',
    'health',
    'login',
    'm',
    'mail',
    'n8n',
    'panel',
    'preview',
    'register',
    'sites',
    'sites-staging',
    'staging',
    'static',
    'status',
    'studio',
    'support',
    'webhook',
    'webhooks',
    'www',
];
$loadedReservedSlugs = is_readable($sharedReservedPath)
    ? json_decode((string) file_get_contents($sharedReservedPath), true)
    : null;
$reservedSlugs = is_array($loadedReservedSlugs) && $loadedReservedSlugs !== []
    ? array_values(array_unique(array_map(static fn ($s): string => strtolower(trim((string) $s)), $loadedReservedSlugs)))
    : $fallbackReservedSlugs;

return [

    /**
     * Parent DNS zone for published customer sites ({slug}.{parent_host}).
     */
    'parent_host' => env('SITE_PUBLISH_PARENT_HOST', $defaultParent),

    'staging_parent_host' => $stagingParent,

    'production_parent_host' => $productionParent,

    /**
     * Custom domains feature flag (OD-05-01).
     * DEFERRED pending Cloudflare for SaaS activation on gosme.my.
     */
    'custom_domains_enabled' => (bool) env('CUSTOM_DOMAINS_ENABLED', false),

    /**
     * Authoritative reserved slugs loaded from shared/reserved-subdomains.json (OD-05-02).
     *
     * @var list<string>
     */
    'reserved_slugs' => $reservedSlugs,

    'slug_max_length' => 63,

    /**
     * Prepended to normalized slugs on staging (public URL demo-{slug}.gosme.my).
     * Override with SITE_PUBLISH_SLUG_PREFIX (empty string disables on staging).
     */
    'slug_prefix' => env('SITE_PUBLISH_SLUG_PREFIX', $defaultSlugPrefix),

    /**
     * Phase B — Cloudflare R2 object mirror + Worker delivery (see PUB-R2-WORKER-1).
     */
    'r2' => [
        'enabled' => (bool) env('SITE_PUBLISH_R2_ENABLED', false),
        'bucket' => env('SITE_PUBLISH_R2_BUCKET', 'vividworks-site-releases-staging'),
        'account_id' => env('CLOUDFLARE_ACCOUNT_ID'),
        'api_token' => env('CLOUDFLARE_API_TOKEN'),
        'strict' => (bool) env('SITE_PUBLISH_R2_STRICT', false),
    ],

    'kv' => [
        'namespace_id' => env('SITE_PUBLISH_KV_NAMESPACE_ID'),
        'strict' => (bool) env('SITE_PUBLISH_KV_STRICT', false),
    ],

];