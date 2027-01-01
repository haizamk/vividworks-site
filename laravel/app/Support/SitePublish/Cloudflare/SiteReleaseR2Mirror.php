<?php

namespace App\Support\SitePublish\Cloudflare;

use App\Models\SiteRelease;
use App\Support\SiteRender\ReleaseStoragePaths;
use Illuminate\Support\Facades\Storage;

final class SiteReleaseR2Mirror
{
    public function __construct(
        private CloudflarePublishApiClient $api,
    ) {}

    public function mirrorIfEnabled(SiteRelease $release): bool
    {
        if (! CloudflarePublishDeliveryConfig::configured()) {
            return false;
        }

        $this->mirror($release);

        return true;
    }

    public function mirror(SiteRelease $release): void
    {
        $paths = $this->releaseRelativePaths($release);
        foreach ($paths as $relative) {
            [$absolute, $normalized] = ReleaseStoragePaths::resolveReadableFile($release->storage_prefix, $relative);
            $objectKey = 'releases/'.$release->id.'/'.$normalized;
            $contents = (string) file_get_contents($absolute);
            $this->api->putR2Object($objectKey, $contents, $this->contentType($normalized));
        }
    }

    /**
     * @return list<string>
     */
    private function releaseRelativePaths(SiteRelease $release): array
    {
        $paths = ['manifest.json', 'robots.txt', 'sitemap.xml'];
        $manifest = $release->manifest;
        if (is_array($manifest) && isset($manifest['files']) && is_array($manifest['files'])) {
            foreach ($manifest['files'] as $file) {
                if (! is_array($file)) {
                    continue;
                }
                $path = $file['path'] ?? null;
                if (is_string($path) && $path !== '') {
                    $paths[] = $path;
                }
            }
        }

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $prefix = trim($release->storage_prefix, '/');
        $paths = array_values(array_unique($paths));

        return array_values(array_filter($paths, function (string $relative) use ($disk, $prefix): bool {
            return $disk->exists($prefix.'/'.$relative);
        }));
    }

    private function contentType(string $relativePath): string
    {
        return match (true) {
            str_ends_with($relativePath, '.html') => 'text/html; charset=utf-8',
            str_ends_with($relativePath, '.css') => 'text/css; charset=utf-8',
            str_ends_with($relativePath, '.json') => 'application/json; charset=utf-8',
            str_ends_with($relativePath, '.txt') => 'text/plain; charset=utf-8',
            str_ends_with($relativePath, '.xml') => 'application/xml; charset=utf-8',
            default => 'application/octet-stream',
        };
    }
}