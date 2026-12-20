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
        $this->assertNull(SitePublishSlug::normalize('app'));
        $this->assertNull(SitePublishSlug::normalize('admin'));
        $this->assertNull(SitePublishSlug::normalize('studio'));
        // Active dogfood slug `vividworks` must remain permitted
        $this->assertSame('vividworks', SitePublishSlug::normalize('vividworks'));
        $this->assertSame('kedai-demo', SitePublishSlug::normalize('Kedai Demo'));
    }

    public function test_publication_prefix_applies_on_staging_config(): void
    {
        config(['site-publishing.slug_prefix' => 'demo-']);
        $this->assertSame('demo-kedai-demo', SitePublishSlug::withPublicationPrefix('kedai-demo'));
        $this->assertSame('demo-kedai', SitePublishSlug::withPublicationPrefix('demo-kedai'));
    }
}