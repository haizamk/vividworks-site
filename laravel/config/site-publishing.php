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

return [

    /**
     * Parent DNS zone for published customer sites ({slug}.{parent_host}).
     */
    'parent_host' => env('SITE_PUBLISH_PARENT_HOST', $defaultParent),

    'staging_parent_host' => $stagingParent,

    'production_parent_host' => $productionParent,

    /**
     * Slugs that cannot be assigned to a project publication.
     *
     * @var list<string>
     */
    'reserved_slugs' => [
        'api',
        'app',
        'admin',
        'studio',
        'auth',
        'login',
        'register',
        'billing',
        'dashboard',
        'account',
        'support',
        'status',
        'www',
        'staging',
        'preview',
        'sites',
        'sites-staging',
        'mail',
        'panel',
        'cdn',
        'static',
        'health',
        'webhook',
        'webhooks',
        'callback',
        'coolify',
        'n8n',
        'gosme',
    ],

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