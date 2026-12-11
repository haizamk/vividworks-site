<?php

namespace Tests\Unit;

use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Support\SitePublish\Cloudflare\CloudflarePublishApiClient;
use App\Support\SitePublish\Cloudflare\SitePublishDeliveryCoordinator;
use App\Support\SitePublish\Cloudflare\SitePublishKvIndex;
use App\Support\SitePublish\Cloudflare\SiteReleaseR2Mirror;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class SitePublishCloudflareDeliveryTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Config::set('sitespec-renderer.output_disk', 'local');
        Config::set('site-publishing.r2.enabled', true);
        Config::set('site-publishing.r2.account_id', 'acc_test');
        Config::set('site-publishing.r2.api_token', 'token_test');
        Config::set('site-publishing.r2.bucket', 'vividworks-site-releases-staging');
        Config::set('site-publishing.kv.namespace_id', 'kv_ns_test');
    }

    public function test_r2_mirror_puts_manifest_and_asset_objects(): void
    {
        Http::fake([
            'api.cloudflare.com/*' => Http::response(['success' => true, 'result' => null], 200),
        ]);

        $release = $this->seedReleaseOnDisk();

        app(SiteReleaseR2Mirror::class)->mirror($release);

        Http::assertSentCount(2);
        Http::assertSent(function ($request) use ($release) {
            return $request->method() === 'PUT'
                && str_contains($request->url(), $release->id)
                && str_contains($request->url(), 'manifest.json');
        });
    }

    public function test_kv_index_writes_slug_pointer(): void
    {
        Http::fake([
            'api.cloudflare.com/*' => Http::response(['success' => true, 'result' => null], 200),
        ]);

        $release = new SiteRelease([
            'id' => (string) Str::uuid(),
            'output_sha256' => str_repeat('a', 64),
            'manifest' => [],
            'storage_prefix' => 'releases/ignored',
        ]);

        $publication = new SitePublication([
            'slug' => 'kedai-demo',
            'parent_host' => 'gosme.my',
            'active_release_id' => $release->id,
        ]);
        $publication->setRelation('activeRelease', $release);

        app(SitePublishKvIndex::class)->syncIfEnabled($publication);

        Http::assertSent(function ($request) use ($release) {
            return $request->method() === 'PUT'
                && str_contains($request->url(), 'pub%3Agosme.my%3Akedai-demo')
                && str_contains((string) $request->body(), $release->id);
        });
    }

    public function test_coordinator_skips_http_when_delivery_disabled(): void
    {
        Config::set('site-publishing.r2.enabled', false);
        Http::fake();

        $release = $this->seedReleaseOnDisk();
        app(SitePublishDeliveryCoordinator::class)->afterReleaseCreated($release);

        Http::assertNothingSent();
    }

    private function seedReleaseOnDisk(): SiteRelease
    {
        $releaseId = (string) Str::uuid();
        $prefix = 'releases/'.$releaseId;
        Storage::disk('local')->put($prefix.'/manifest.json', '{"ok":true}');
        Storage::disk('local')->put($prefix.'/pages/index.html', '<html></html>');

        return new SiteRelease([
            'id' => $releaseId,
            'output_sha256' => str_repeat('b', 64),
            'manifest' => [
                'files' => [
                    ['path' => 'pages/index.html'],
                ],
            ],
            'storage_prefix' => $prefix,
        ]);
    }
}