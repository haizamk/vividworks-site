<?php

namespace App\Support\SiteRender;

use App\Models\SiteRelease;

final class SiteReleasePublishResult
{
    public function __construct(
        public bool $success,
        public ?SiteRelease $release,
        public ?string $errorMessage,
        public ?string $errorCode,
    ) {}

    public static function success(SiteRelease $release): self
    {
        return new self(true, $release, null, null);
    }

    public static function failure(string $message, string $code): self
    {
        return new self(false, null, $message, $code);
    }
}