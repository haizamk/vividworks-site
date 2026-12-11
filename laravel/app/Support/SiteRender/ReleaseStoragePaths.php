<?php

namespace App\Support\SiteRender;

use Illuminate\Support\Facades\Storage;

/**
 * Resolve files under a fixed storage prefix (render or immutable release).
 */
final class ReleaseStoragePaths
{
    /**
     * @return array{0: string, 1: string} Absolute path and normalized relative file path.
     */
    public static function resolveReadableFile(string $storagePrefix, string $relativePath): array
    {
        $relativePath = trim(str_replace('\\', '/', $relativePath), '/');
        if ($relativePath === '' || str_contains($relativePath, '..')) {
            throw new SiteRenderException('Invalid release path.');
        }

        $diskName = (string) config('sitespec-renderer.output_disk', 'local');
        $disk = Storage::disk($diskName);
        $baseRelative = trim($storagePrefix, '/');
        $fileRelative = $baseRelative.'/'.$relativePath;

        if (! $disk->exists($fileRelative)) {
            throw new SiteRenderException('Release file not found.');
        }

        $baseAbsolute = realpath($disk->path($baseRelative));
        $fileAbsolute = realpath($disk->path($fileRelative));

        if ($baseAbsolute === false || $fileAbsolute === false) {
            throw new SiteRenderException('Release storage path is unavailable.');
        }

        if (! str_starts_with($fileAbsolute, $baseAbsolute.DIRECTORY_SEPARATOR) && $fileAbsolute !== $baseAbsolute) {
            throw new SiteRenderException('Invalid release path.');
        }

        return [$fileAbsolute, $relativePath];
    }
}