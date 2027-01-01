<?php

namespace App\Support\SiteRender;

use Illuminate\Support\Facades\File;

final class SiteReleaseSeoFiles
{
    /**
     * Write real, crawl-safe `robots.txt` and `sitemap.xml` into a published release directory.
     * `sitemap.xml` is only generated when a valid `https://` public base URL is provided,
     * and pages marked `noindex` are excluded.
     *
     * @param  array<string, mixed>  $sitespec
     */
    public static function writeToDirectory(string $releaseDir, array $sitespec, ?string $publicBaseUrl = null): void
    {
        if (! is_dir($releaseDir)) {
            return;
        }

        $base = self::normalizeHttpsBaseUrl($publicBaseUrl);
        $robots = self::buildRobotsTxt($base);
        File::put(rtrim($releaseDir, '/').'/robots.txt', $robots);

        $sitemap = self::buildSitemapXml($sitespec, $base, now()->toDateString());
        if ($sitemap !== null) {
            File::put(rtrim($releaseDir, '/').'/sitemap.xml', $sitemap);
        }
    }

    public static function buildRobotsTxt(?string $httpsBaseUrl): string
    {
        $lines = ['User-agent: *', 'Allow: /'];
        if ($httpsBaseUrl !== null) {
            $lines[] = '';
            $lines[] = 'Sitemap: '.$httpsBaseUrl.'/sitemap.xml';
        }

        return implode("\n", $lines)."\n";
    }

    /**
     * @param  array<string, mixed>  $sitespec
     */
    public static function buildSitemapXml(array $sitespec, ?string $httpsBaseUrl, ?string $lastModDate = null): ?string
    {
        if ($httpsBaseUrl === null) {
            return null;
        }

        $pages = isset($sitespec['pages']) && is_array($sitespec['pages']) ? $sitespec['pages'] : [];
        if ($pages === []) {
            return null;
        }

        $siteRobots = strtolower((string) ($sitespec['seo']['robots'] ?? 'index, follow'));
        $validDate = is_string($lastModDate) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $lastModDate) === 1 ? $lastModDate : null;
        $entries = [];

        foreach ($pages as $page) {
            if (! is_array($page)) {
                continue;
            }
            $slug = trim((string) ($page['slug'] ?? ''));
            if ($slug === '') {
                continue;
            }
            $pageRobots = strtolower((string) ($page['seo']['robots'] ?? $siteRobots));
            if (str_contains($pageRobots, 'noindex')) {
                continue;
            }
            $canonical = isset($page['seo']['canonical_url']) && is_string($page['seo']['canonical_url'])
                ? self::normalizeHttpsUrl($page['seo']['canonical_url'])
                : null;
            $loc = $canonical ?? ($slug === 'home' ? $httpsBaseUrl.'/' : $httpsBaseUrl.'/'.rawurlencode($slug).'.html');
            $escapedLoc = htmlspecialchars($loc, ENT_XML1 | ENT_COMPAT, 'UTF-8');

            $block = "  <url>\n    <loc>{$escapedLoc}</loc>\n";
            if ($validDate !== null) {
                $block .= "    <lastmod>{$validDate}</lastmod>\n";
            }
            $block .= '  </url>';
            $entries[] = $block;
        }

        if ($entries === []) {
            return null;
        }

        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            ."<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
            .implode("\n", $entries)."\n"
            ."</urlset>\n";
    }

    private static function normalizeHttpsBaseUrl(?string $raw): ?string
    {
        $url = self::normalizeHttpsUrl($raw);

        return $url !== null ? rtrim($url, '/') : null;
    }

    private static function normalizeHttpsUrl(?string $raw): ?string
    {
        if ($raw === null) {
            return null;
        }
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return null;
        }
        $parts = parse_url($trimmed);
        if (! is_array($parts) || strtolower((string) ($parts['scheme'] ?? '')) !== 'https' || empty($parts['host'])) {
            return null;
        }

        return $trimmed;
    }
}
