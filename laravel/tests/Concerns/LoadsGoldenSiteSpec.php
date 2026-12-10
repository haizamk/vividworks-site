<?php

namespace Tests\Concerns;

trait LoadsGoldenSiteSpec
{
    /**
     * @return array<string, mixed>
     */
    protected function goldenMinimalSiteSpec(): array
    {
        $path = dirname(__DIR__, 3).'/packages/sitespec-renderer/fixtures/sitespec/golden-minimal-clean.json';
        if (! is_file($path)) {
            $this->fail('Golden SiteSpec fixture missing at '.$path);
        }

        /** @var array<string, mixed> $spec */
        $spec = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        return $spec;
    }
}