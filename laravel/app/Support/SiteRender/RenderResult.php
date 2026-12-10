<?php

namespace App\Support\SiteRender;

/**
 * Outcome of one renderer CLI invocation.
 */
final class RenderResult
{
    /**
     * @param  array<string, mixed>|null  $manifest
     */
    public function __construct(
        public bool $success,
        public ?string $outputDirectory,
        public ?array $manifest,
        public string $stderr,
        public int $exitCode,
        public int $durationMs,
        public ?string $errorMessage = null,
        public bool $timedOut = false,
    ) {}

    public static function failure(
        string $message,
        int $exitCode = 1,
        string $stderr = '',
        int $durationMs = 0,
        bool $timedOut = false,
        ?string $outputDirectory = null,
    ): self {
        return new self(
            success: false,
            outputDirectory: $outputDirectory,
            manifest: null,
            stderr: $stderr,
            exitCode: $exitCode,
            durationMs: $durationMs,
            errorMessage: $message,
            timedOut: $timedOut,
        );
    }
}