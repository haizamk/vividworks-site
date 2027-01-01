<?php

namespace App\Support\SiteRender;

use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

final class SiteReleaseFileResponse
{
    /**
     * @return array{0: string, 1: string} Laravel-style relative paths under release prefix.
     */
    public static function mapPublicPath(string $publicPath): string
    {
        $publicPath = trim(str_replace('\\', '/', $publicPath), '/');
        if ($publicPath === '') {
            return 'pages/index.html';
        }

        if ($publicPath === 'manifest.json') {
            return 'manifest.json';
        }

        if ($publicPath === 'robots.txt' || $publicPath === 'sitemap.xml') {
            return $publicPath;
        }

        if (str_starts_with($publicPath, 'pages/') || str_starts_with($publicPath, 'assets/')) {
            return $publicPath;
        }

        if (str_ends_with($publicPath, '.html')) {
            return 'pages/'.$publicPath;
        }

        return 'pages/'.$publicPath.'.html';
    }

    public static function respond(string $storagePrefix, string $relativePath): BinaryFileResponse
    {
        [$absolutePath, $normalized] = ReleaseStoragePaths::resolveReadableFile($storagePrefix, $relativePath);

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        if (! $disk->exists($storagePrefix.'/'.$normalized)) {
            abort(404);
        }

        return response()->file($absolutePath, [
            'Content-Type' => self::contentTypeFor($normalized),
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => self::cacheControlFor($normalized),
        ]);
    }

    public static function cacheControlFor(string $relativePath): string
    {
        if (preg_match('/^assets\/.+[.-][a-f0-9]{8,64}\.[a-z0-9]+$/i', $relativePath) === 1) {
            return 'public, max-age=31536000, immutable';
        }

        return 'public, max-age=0, must-revalidate';
    }

    private static function contentTypeFor(string $relativePath): string
    {
        return match (true) {
            str_ends_with($relativePath, '.html') => 'text/html; charset=UTF-8',
            str_ends_with($relativePath, '.css') => 'text/css; charset=UTF-8',
            str_ends_with($relativePath, '.json') => 'application/json; charset=UTF-8',
            str_ends_with($relativePath, '.txt') => 'text/plain; charset=UTF-8',
            str_ends_with($relativePath, '.xml') => 'application/xml; charset=UTF-8',
            default => 'application/octet-stream',
        };
    }
}