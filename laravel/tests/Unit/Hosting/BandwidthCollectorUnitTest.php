<?php

namespace Tests\Unit\Hosting;

use App\Services\Hosting\Bandwidth\CacheStatusClassifier;
use App\Services\Hosting\Bandwidth\CloudflareGraphqlBandwidthClient;
use App\Services\Hosting\Bandwidth\HostnameTenantMapper;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BandwidthCollectorUnitTest extends TestCase
{
    public function test_graphql_query_uses_canonical_client_request_http_host_field(): void
    {
        $this->assertStringContainsString('clientRequestHttpHost', CloudflareGraphqlBandwidthClient::GRAPHQL_QUERY);
        $this->assertStringNotContainsString('clientRequestHTTPHost', CloudflareGraphqlBandwidthClient::GRAPHQL_QUERY);
        $this->assertStringContainsString('edgeResponseBytes', CloudflareGraphqlBandwidthClient::GRAPHQL_QUERY);
        $this->assertStringContainsString('cacheStatus', CloudflareGraphqlBandwidthClient::GRAPHQL_QUERY);
    }

    public function test_hostname_normalization_handles_case_port_and_trailing_dot(): void
    {
        $this->assertSame('kafe-farhan.gosme.my', HostnameTenantMapper::normalizeHostname('  Kafe-Farhan.GOSME.MY:443. '));
        $this->assertSame('', HostnameTenantMapper::normalizeHostname('   '));
    }

    public function test_cache_status_classifier_groups_hit_miss_and_unknown_statuses(): void
    {
        $this->assertSame('hit', CacheStatusClassifier::classify('HIT'));
        $this->assertSame('hit', CacheStatusClassifier::classify('revalidated'));
        $this->assertSame('hit', CacheStatusClassifier::classify('stale'));

        $this->assertSame('miss', CacheStatusClassifier::classify('miss'));
        $this->assertSame('miss', CacheStatusClassifier::classify('none'));
        $this->assertSame('miss', CacheStatusClassifier::classify('dynamic'));
        $this->assertSame('miss', CacheStatusClassifier::classify('expired'));
        $this->assertSame('miss', CacheStatusClassifier::classify('bypass'));

        $this->assertSame('unknown', CacheStatusClassifier::classify('weird_new_status'));
        $this->assertSame('unknown', CacheStatusClassifier::classify(''));
    }

    public function test_client_returns_missing_config_when_token_or_zone_absent(): void
    {
        Config::set('hosting-usage.cloudflare.api_token', '');
        Config::set('hosting-usage.cloudflare.zone_id', '');

        $client = app(CloudflareGraphqlBandwidthClient::class);
        $res = $client->fetchWindow(
            CarbonImmutable::parse('2026-12-24T00:00:00Z'),
            CarbonImmutable::parse('2026-12-24T23:59:59Z'),
        );

        $this->assertSame('MISSING_CONFIG', $res->status);
        $this->assertFalse($res->isComplete());
    }

    public function test_client_parses_valid_response_and_detects_truncated_window(): void
    {
        Config::set('hosting-usage.cloudflare.api_token', 'secret-test-token-do-not-leak');
        Config::set('hosting-usage.cloudflare.zone_id', 'zone-123');
        Config::set('hosting-usage.cloudflare.query_limit', 2);

        Http::fake([
            'api.cloudflare.com/*' => Http::response([
                'data' => [
                    'viewer' => [
                        'zones' => [[
                            'httpRequestsAdaptiveGroups' => [
                                [
                                    'sum' => ['edgeResponseBytes' => 1500],
                                    'count' => 3,
                                    'dimensions' => ['clientRequestHttpHost' => 'a.gosme.my', 'cacheStatus' => 'hit'],
                                ],
                                [
                                    'sum' => ['edgeResponseBytes' => 2500],
                                    'count' => 5,
                                    'dimensions' => ['clientRequestHttpHost' => 'b.gosme.my', 'cacheStatus' => 'none'],
                                ],
                            ],
                        ]],
                    ],
                ],
                'errors' => null,
            ], 200),
        ]);

        $client = app(CloudflareGraphqlBandwidthClient::class);
        $res = $client->fetchWindow(
            CarbonImmutable::parse('2026-12-24T00:00:00Z'),
            CarbonImmutable::parse('2026-12-24T23:59:59Z'),
        );

        $this->assertSame('INCOMPLETE', $res->status);
        $this->assertTrue($res->truncated);
        $this->assertFalse($res->isComplete());
        $this->assertCount(2, $res->rows);
        $this->assertSame(1500, $res->rows[0]['edge_response_bytes']);
    }

    public function test_client_redacts_token_on_graphql_error_and_handles_http_failure(): void
    {
        Config::set('hosting-usage.cloudflare.api_token', 'super-secret-xyz');
        Config::set('hosting-usage.cloudflare.zone_id', 'zone-123');
        Config::set('hosting-usage.cloudflare.max_retries', 0);

        Http::fake([
            'api.cloudflare.com/*' => Http::response([
                'errors' => [['message' => 'Auth failed with super-secret-xyz']],
            ], 200),
        ]);

        $client = app(CloudflareGraphqlBandwidthClient::class);
        $res = $client->fetchWindow(
            CarbonImmutable::parse('2026-12-24T00:00:00Z'),
            CarbonImmutable::parse('2026-12-24T23:59:59Z'),
        );

        $this->assertSame('FAILED', $res->status);
        $this->assertStringNotContainsString('super-secret-xyz', (string) $res->errorMessage);
        $this->assertStringContainsString('[REDACTED]', (string) $res->errorMessage);
    }
}
