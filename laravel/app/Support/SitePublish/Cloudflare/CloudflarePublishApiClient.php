<?php

namespace App\Support\SitePublish\Cloudflare;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class CloudflarePublishApiClient
{
    private const API_BASE = 'https://api.cloudflare.com/client/v4';

    public function putR2Object(string $objectKey, string $body, string $contentType): void
    {
        $encodedKey = $this->encodeObjectKey($objectKey);
        $url = sprintf(
            '%s/accounts/%s/r2/buckets/%s/objects/%s',
            self::API_BASE,
            CloudflarePublishDeliveryConfig::accountId(),
            rawurlencode(CloudflarePublishDeliveryConfig::bucket()),
            $encodedKey,
        );

        $response = $this->client(120)
            ->withHeaders(['Content-Type' => $contentType])
            ->withBody($body, $contentType)
            ->put($url);

        $this->assertSuccess($response, 'R2 put');
    }

    public function deleteR2Object(string $objectKey): void
    {
        $encodedKey = $this->encodeObjectKey($objectKey);
        $url = sprintf(
            '%s/accounts/%s/r2/buckets/%s/objects/%s',
            self::API_BASE,
            CloudflarePublishDeliveryConfig::accountId(),
            rawurlencode(CloudflarePublishDeliveryConfig::bucket()),
            $encodedKey,
        );

        $response = $this->client()->delete($url);
        if ($response->status() === 404) {
            return;
        }

        $this->assertSuccess($response, 'R2 delete');
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function putKvValue(string $key, array $payload): void
    {
        $url = sprintf(
            '%s/accounts/%s/storage/kv/namespaces/%s/values/%s',
            self::API_BASE,
            CloudflarePublishDeliveryConfig::accountId(),
            CloudflarePublishDeliveryConfig::kvNamespaceId(),
            rawurlencode($key),
        );

        $response = $this->client()
            ->withHeaders(['Content-Type' => 'application/json'])
            ->withBody(json_encode($payload, JSON_THROW_ON_ERROR), 'application/json')
            ->put($url);

        $this->assertSuccess($response, 'KV put');
    }

    public function deleteKvValue(string $key): void
    {
        $url = sprintf(
            '%s/accounts/%s/storage/kv/namespaces/%s/values/%s',
            self::API_BASE,
            CloudflarePublishDeliveryConfig::accountId(),
            CloudflarePublishDeliveryConfig::kvNamespaceId(),
            rawurlencode($key),
        );

        $response = $this->client()->delete($url);
        $this->assertSuccess($response, 'KV delete');
    }

    private function client(int $timeout = 60): PendingRequest
    {
        $token = CloudflarePublishDeliveryConfig::apiToken();
        if ($token === null) {
            throw new RuntimeException('Cloudflare API token is not configured.');
        }

        return Http::withToken($token)
            ->timeout($timeout)
            ->acceptJson();
    }

    private function assertSuccess(Response $response, string $operation): void
    {
        if ($response->successful() && ($response->json('success') === true || $response->status() === 200)) {
            return;
        }

        $message = $response->json('errors.0.message') ?? $response->body();
        throw new RuntimeException($operation.' failed: '.$message);
    }

    private function encodeObjectKey(string $key): string
    {
        return implode('/', array_map('rawurlencode', explode('/', $key)));
    }
}