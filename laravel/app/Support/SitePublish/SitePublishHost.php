<?php

namespace App\Support\SitePublish;

final class SitePublishHost
{
    public static function parentHost(): string
    {
        return (string) config('site-publishing.parent_host');
    }

    /**
     * Extract publication slug from request host, or null when host is not a publish subdomain.
     */
    public static function slugFromHost(string $host): ?string
    {
        $host = strtolower(trim($host));
        if ($host === '') {
            return null;
        }

        $portPos = strpos($host, ':');
        if ($portPos !== false) {
            $host = substr($host, 0, $portPos);
        }

        $parent = self::parentHost();
        $suffix = '.'.$parent;
        if (! str_ends_with($host, $suffix)) {
            return null;
        }

        $slug = substr($host, 0, -strlen($suffix));
        if ($slug === '' || str_contains($slug, '.')) {
            return null;
        }

        return SitePublishSlug::isValid($slug) ? $slug : null;
    }

    public static function publicSiteUrl(string $slug): string
    {
        return 'https://'.$slug.'.'.self::parentHost();
    }
}