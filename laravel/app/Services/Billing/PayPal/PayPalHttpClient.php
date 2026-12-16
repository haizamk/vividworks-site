<?php

namespace App\Services\Billing\PayPal;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

final class PayPalHttpClient
{
    /** @param  'paypal_sandbox'|'paypal_live'  $configKey */
    public function __construct(
        private readonly string $configKey = 'paypal_sandbox',
    ) {}

    public function apiBase(): string
    {
        return (string) config("billing.{$this->configKey}.api_base");
    }

    public function accessToken(): string
    {
        return Cache::remember('billing:paypal_token:'.$this->configKey, 3000, function (): string {
            $clientId = (string) config("billing.{$this->configKey}.client_id");
            $secret = (string) config("billing.{$this->configKey}.client_secret");

            if ($clientId === '' || $secret === '') {
                throw new \RuntimeException('PayPal credentials are not configured.');
            }

            $response = Http::asForm()
                ->withBasicAuth($clientId, $secret)
                ->acceptJson()
                ->post($this->apiBase().'/v1/oauth2/token', [
                    'grant_type' => 'client_credentials',
                ]);

            if (! $response->successful()) {
                throw new \RuntimeException('PayPal OAuth failed.');
            }

            $token = $response->json('access_token');
            if (! is_string($token) || $token === '') {
                throw new \RuntimeException('PayPal OAuth token missing.');
            }

            return $token;
        });
    }

    /**
     * @param  array<string, mixed>|null  $json
     * @return array{status: int, json: array<string, mixed>|null, body: string}
     */
    public function request(string $method, string $path, ?array $json = null): array
    {
        $token = $this->accessToken();
        $url = $this->apiBase().$path;

        $pending = Http::withToken($token)->acceptJson();
        $upper = strtoupper($method);
        $response = match ($upper) {
            'GET' => $pending->get($url),
            'POST' => $json === null ? $pending->post($url) : $pending->post($url, $json),
            'PATCH' => $json === null ? $pending->patch($url) : $pending->patch($url, $json),
            default => $pending->send($upper, $url, $json === null ? [] : ['json' => $json]),
        };

        $body = $response->body();
        $decoded = $response->json();

        return [
            'status' => $response->status(),
            'json' => is_array($decoded) ? $decoded : null,
            'body' => $body,
        ];
    }
}