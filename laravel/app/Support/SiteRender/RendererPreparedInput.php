<?php

namespace App\Support\SiteRender;

/**
 * File paths passed to the renderer CLI; temp files live under {@see $tempDirectory}.
 */
final class RendererPreparedInput
{
    public function __construct(
        public string $specPath,
        public string $profilePath,
        public string $mediaPath,
        public string $outputDirectory,
        public string $tempDirectory,
        public string $businessProjectId,
        public string $generationId,
    ) {}
}