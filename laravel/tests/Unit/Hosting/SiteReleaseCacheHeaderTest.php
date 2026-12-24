<?php

namespace Tests\Unit\Hosting;

use App\Support\SiteRender\SiteReleaseFileResponse;
use Tests\TestCase;

class SiteReleaseCacheHeaderTest extends TestCase
{
    public function test_only_fingerprinted_assets_receive_immutable_cache_control(): void
    {
        $this->assertSame(
            'public, max-age=31536000, immutable',
            SiteReleaseFileResponse::cacheControlFor('assets/site.a1b2c3d4e5f6.css'),
        );
        $this->assertSame(
            'public, max-age=0, must-revalidate',
            SiteReleaseFileResponse::cacheControlFor('assets/site.css'),
        );
        $this->assertSame(
            'public, max-age=0, must-revalidate',
            SiteReleaseFileResponse::cacheControlFor('pages/index.html'),
        );
        $this->assertSame(
            'public, max-age=0, must-revalidate',
            SiteReleaseFileResponse::cacheControlFor('manifest.json'),
        );
    }
}
