<?php

namespace App\Services\Hosting\Bandwidth;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Http;
use Throwable;

/**
 * Read-only Cloudflare GraphQL Analytics client for httpRequestsAdaptiveGroups.
 * Uses canonical field `clientRequestHttpHost` (NOT deprecated `clientRequestHTTPHost`).
 * Never logs or exposes CLOUDFLARE_API_TOKEN in exceptions or logs.
 */
final class CloudflareGraphqlBandwidthClient
{
    public const GRAPHQL_QUERY = <<<'GRAPHQL'
query($zoneTag: string!, $since: Time!, $until: Time!, $limit: Int!) {
  viewer {
    zones(filter: { zoneTag: $zoneTag }) {
      httpRequestsAdaptiveGroups(
        limit: $limit
        filter: { datetime_geq: $since, datetime_leq: $until }
      ) {
        sum { edgeResponseBytes }
        count
        dimensions {
          clientRequestHttpHost
          cacheStatus
        }
      }
    }
  }
}
GRAPHQL;

    public function fetchWindow(CarbonImmutable $windowStartUtc, CarbonImmutable $windowEndUtc): BandwidthFetchResult
    {
        $token = trim((string) config('hosting-usage.cloudflare.api_token', ''));
        $zoneId = trim((string) config('hosting-usage.cloudflare.zone_id', ''));

        if ($token === '' || $zoneId === '') {
            return new BandwidthFetchResult(
                status: 'MISSING_CONFIG',
                errorMessage: 'Cloudflare Analytics credentials are not configured (CLOUDFLARE_API_TOKEN / CLOUDFLARE_ZONE_ID).',
            );
        }

        $endpoint = (string) config('hosting-usage.cloudflare.graphql_endpoint', 'https://api.cloudflare.com/client/v4/graphql');
        $timeout = max(5, (int) config('hosting-usage.cloudflare.timeout_seconds', 20));
        $maxRetries = max(0, (int) config('hosting-usage.cloudflare.max_retries', 2));
        $limit = max(1, (int) config('hosting-usage.cloudflare.query_limit', 10000));

        $payload = [
            'query' => self::GRAPHQL_QUERY,
            'variables' => [
                'zoneTag' => $zoneId,
                'since' => $windowStartUtc->utc()->toIso8601ZuluString(),
                'until' => $windowEndUtc->utc()->toIso8601ZuluString(),
                'limit' => $limit,
            ],
        ];

        $attempt = 0;
        $lastError = 'Unknown Cloudflare GraphQL failure.';

        while ($attempt <= $maxRetries) {
            $attempt++;
            try {
                $response = Http::withToken($token)
                    ->acceptJson()
                    ->asJson()
                    ->timeout($timeout)
                    ->post($endpoint, $payload);

                if (! $response->successful()) {
                    $lastError = sprintf('Cloudflare GraphQL HTTP %d.', $response->status());
                    if ($response->status() < 500 && $response->status() !== 429) {
                        return new BandwidthFetchResult(status: 'FAILED', errorMessage: $lastError);
                    }
                    continue;
                }

                $body = $response->json();
                if (! is_array($body)) {
                    return new BandwidthFetchResult(status: 'FAILED', errorMessage: 'Invalid JSON response from Cloudflare GraphQL.');
                }

                if (! empty($body['errors']) && is_array($body['errors'])) {
                    $messages = array_filter(array_map(
                        static fn ($err): string => is_array($err) && isset($err['message']) ? (string) $err['message'] : '',
                        $body['errors'],
                    ));
                    $safeMessage = $messages !== []
                        ? implode('; ', array_map(static fn (string $m): string => str_replace($token, '[REDACTED]', $m), $messages))
                        : 'Cloudflare GraphQL returned errors.';

                    return new BandwidthFetchResult(status: 'FAILED', errorMessage: $safeMessage);
                }

                $zones = $body['data']['viewer']['zones'] ?? null;
                if (! is_array($zones) || ! isset($zones[0]['httpRequestsAdaptiveGroups']) || ! is_array($zones[0]['httpRequestsAdaptiveGroups'])) {
                    return new BandwidthFetchResult(
                        status: 'INCOMPLETE',
                        errorMessage: 'Cloudflare GraphQL response missing viewer.zones.httpRequestsAdaptiveGroups.',
                    );
                }

                $groups = $zones[0]['httpRequestsAdaptiveGroups'];
                $truncated = count($groups) >= $limit;
                $rows = [];

                foreach ($groups as $group) {
                    if (! is_array($group)) {
                        continue;
                    }
                    $dims = is_array($group['dimensions'] ?? null) ? $group['dimensions'] : [];
                    $sum = is_array($group['sum'] ?? null) ? $group['sum'] : [];

                    $host = (string) ($dims['clientRequestHttpHost'] ?? '');
                    $cacheStatus = (string) ($dims['cacheStatus'] ?? 'unknown');
                    $bytes = max(0, (int) ($sum['edgeResponseBytes'] ?? 0));
                    $count = max(0, (int) ($group['count'] ?? 0));

                    $rows[] = [
                        'hostname' => $host,
                        'cache_status' => $cacheStatus,
                        'edge_response_bytes' => $bytes,
                        'count' => $count,
                    ];
                }

                return new BandwidthFetchResult(
                    status: $truncated ? 'INCOMPLETE' : 'OK',
                    rows: $rows,
                    truncated: $truncated,
                    errorMessage: $truncated
                        ? sprintf('GraphQL result hit query limit (%d); window marked INCOMPLETE.', $limit)
                        : null,
                );
            } catch (Throwable $exception) {
                $lastError = str_replace($token, '[REDACTED]', $exception->getMessage());
            }
        }

        return new BandwidthFetchResult(status: 'FAILED', errorMessage: $lastError);
    }
}
