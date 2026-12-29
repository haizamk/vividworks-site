<?php

namespace Tests\Unit\Hosting;

use App\Services\Hosting\Bandwidth\HostnameTenantMapper;
use App\Support\SitePublish\SitePublishSlug;
use Tests\TestCase;

class ReservedSubdomainsParityTest extends TestCase
{
    public function test_reserved_slugs_match_authoritative_shared_json_across_laravel_and_collector(): void
    {
        $path = dirname(__DIR__, 4).'/shared/reserved-subdomains.json';
        $this->assertFileExists($path);

        $expected = json_decode((string) file_get_contents($path), true);
        $this->assertIsArray($expected);
        sort($expected);

        $configList = config('site-publishing.reserved_slugs');
        $this->assertIsArray($configList);
        $sortedConfig = $configList;
        sort($sortedConfig);

        $collectorList = HostnameTenantMapper::reservedSlugs();
        $sortedCollector = $collectorList;
        sort($sortedCollector);

        $this->assertCount(31, $expected);
        $this->assertSame($expected, $sortedConfig);
        $this->assertSame($expected, $sortedCollector);

        foreach (['account', 'support', 'status', 'www', 'm', 'app', 'api', 'gosme', 'db', 'dialysis'] as $slug) {
            $this->assertFalse(SitePublishSlug::isValid($slug), "Expected {$slug} to be rejected by SitePublishSlug::isValid");
        }

        $this->assertTrue(SitePublishSlug::isValid('kafe-farhan'));
        $this->assertFalse((bool) config('site-publishing.custom_domains_enabled', false));
    }
}
