<?php

namespace App\Support\DesignAgent;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use JsonException;
use RuntimeException;

/**
 * POST the design request to the Design Agent webhook.
 *
 * The header name is configuration. The workflow only records that the
 * webhook uses header auth; it does not store the header name in the node.
 */
class HttpDesignAgentClient implements DesignAgentClient
{
    public function send(array $payload): DesignAgentResponse
    {
        $url = (string) config('services.vividai.design_agent_url');
        if ($url === '') {
            throw new RuntimeException('Design Agent URL is not configured.');
        }

        $timeoutSeconds = DesignAgentHttpLimits::timeoutSeconds();
        $maxResponseBytes = DesignAgentHttpLimits::maxResponseBytes();

        $request = Http::acceptJson()
            ->timeout($timeoutSeconds);

        $header = (string) config('services.vividai.design_agent_header');
        $token = (string) config('services.vividai.design_agent_token');
        if ($header !== '' && $token !== '') {
            $request = $request->withHeader($header, $token);
        }

        try {
            $response = $request->post($url, $payload);
        } catch (ConnectionException $exception) {
            throw new RuntimeException('Design Agent could not be reached.', 0, $exception);
        }

        $rawBody = $response->body();
        if (strlen($rawBody) > $maxResponseBytes) {
            throw new DesignAgentResponseTooLargeException;
        }

        $decoded = self::decodeResponseJson($rawBody);
        if ($decoded === null && trim($rawBody) !== '' && trim($rawBody) !== 'null') {
            return new DesignAgentResponse($response->status(), null);
        }

        return new DesignAgentResponse($response->status(), $decoded);
    }

    /**
     * Decode the raw W1 body in object mode so JSON objects stay stdClass.
     *
     * Laravel's Response::json() uses associative arrays and can turn objects
     * such as {"0":"alpha","1":"beta"} into PHP lists. That distinction must
     * survive until DesignAgentSyncPayloadHasher runs.
     */
    private static function decodeResponseJson(string $rawBody): mixed
    {
        $trimmed = trim($rawBody);
        if ($trimmed === '') {
            return null;
        }

        try {
            return json_decode($trimmed, false, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return null;
        }
    }
}
