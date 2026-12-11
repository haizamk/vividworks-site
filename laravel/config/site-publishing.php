<?php

$stagingParent = env('SITE_PUBLISH_PARENT_HOST_STAGING', 'sites-staging.vividworks.my');
$productionParent = env('SITE_PUBLISH_PARENT_HOST_PRODUCTION', 'sites.vividworks.my');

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
    ],

    'slug_max_length' => 63,

];