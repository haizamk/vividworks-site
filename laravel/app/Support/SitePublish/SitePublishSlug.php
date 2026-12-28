<?php

namespace App\Support\SitePublish;

final class SitePublishSlug
{
    public static function normalize(string $raw): ?string
    {
        $slug = strtolower(trim($raw));
        if ($slug === '') {
            return null;
        }

        $slug = (string) preg_replace('/[^a-z0-9-]+/', '-', $slug);
        $slug = trim($slug, '-');
        if ($slug === '') {
            return null;
        }

        $max = (int) config('site-publishing.slug_max_length', 63);
        if (strlen($slug) > $max) {
            $slug = substr($slug, 0, $max);
            $slug = rtrim($slug, '-');
        }

        if ($slug === '' || ! self::isValid($slug)) {
            return null;
        }

        return $slug;
    }

    public static function isValid(string $slug): bool
    {
        $max = (int) config('site-publishing.slug_max_length', 63);
        if (strlen($slug) > $max || strlen($slug) < 1) {
            return false;
        }

        if (! preg_match('/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $slug)) {
            return false;
        }

        if (str_starts_with($slug, 'xn--')) {
            return false;
        }

        /** @var list<string> $reserved */
        $reserved = config('site-publishing.reserved_slugs', []);

        return ! in_array($slug, $reserved, true);
    }

    /**
     * Apply environment slug prefix (e.g. demo- on staging API).
     */
    public static function withPublicationPrefix(string $slug): string
    {
        $prefix = (string) config('site-publishing.slug_prefix', '');
        if ($prefix === '' || str_starts_with($slug, $prefix)) {
            return $slug;
        }

        $combined = $prefix.$slug;
        $max = (int) config('site-publishing.slug_max_length', 63);
        if (strlen($combined) > $max) {
            $combined = substr($combined, 0, $max);
            $combined = rtrim($combined, '-');
        }

        if ($combined === '' || ! self::isValid($combined)) {
            return $slug;
        }

        return $combined;
    }
}