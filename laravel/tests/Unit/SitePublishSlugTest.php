<?php

namespace Tests\Unit;

use App\Support\SitePublish\SitePublishHost;
use App\Support\SitePublish\SitePublishSlug;
use Tests\TestCase;

class SitePublishSlugTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['site-publishing.parent_host' => 'sites-staging.test']);
    }

    public function test_slug_from_host_parses_subdomain(): void
    {
        $this->assertSame('kedai-demo', SitePublishHost::slugFromHost('kedai-demo.sites-staging.test'));
        $this->assertNull(SitePublishHost::slugFromHost('api-staging.test'));
    }

    public function test_normalize_rejects_reserved_slugs(): void
    {
        $this->assertNull(SitePublishSlug::normalize('API'));
        $this->assertSame('kedai-demo', SitePublishSlug::normalize('Kedai Demo'));
    }
}