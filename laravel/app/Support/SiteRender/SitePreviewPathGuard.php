<?php

namespace App\Support\SiteRender;

use Illuminate\Support\Facades\Storage;

/**
 * Resolves preview files under a generation render directory and blocks path traversal.
 */
final class SitePreviewPathGuard
{
    public function __construct(
        private RendererInputFactory $inputFactory,
    ) {}

    /** @return array{0: string, 1: string} */
    public function resolveReadableFile(string $businessProjectId, string $generationId, string $relativePath): array
    {
        $relativePath = trim(str_replace('\\', '/', $relativePath), '/');
        if ($relativePath === '' || str_contains($relativePath, '..')) {
            throw new SiteRenderException('Invalid preview path.');
        }

        $diskName = (string) config('sitespec-renderer.output_disk', 'local');
        $disk = Storage::disk($diskName);
        $renderRelative = $this->inputFactory->outputRelativePath($businessProjectId, $generationId);
        $fileRelative = $renderRelative.'/'.$relativePath;

        if (! $disk->exists($fileRelative)) {
            throw new SiteRenderException('Preview file not found. POST render for this generation first.');
        }

        $baseAbsolute = realpath($disk->path($renderRelative));
        $fileAbsolute = realpath($disk->path($fileRelative));

        if ($baseAbsolute === false || $fileAbsolute === false) {
            throw new SiteRenderException('Preview storage path is unavailable.');
        }

        if (! str_starts_with($fileAbsolute, $baseAbsolute.DIRECTORY_SEPARATOR) && $fileAbsolute !== $baseAbsolute) {
            throw new SiteRenderException('Invalid preview path.');
        }

        return [$fileAbsolute, $relativePath];
    }

    public function manifestRelative(string $businessProjectId, string $generationId): string
    {
        return $this->inputFactory->outputRelativePath($businessProjectId, $generationId).'/manifest.json';
    }
}