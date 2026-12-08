<?php

namespace App\Support\DesignAgent;

use Illuminate\Http\Client\ConnectionException;
use JsonException;
use RuntimeException;
use stdClass;

/**
 * Forwards invoke payloads to the synchronous Design Agent webhook and classifies the delivery.
 */
class HttpDesignInvokeStub implements DesignInvokeStub
{
    public function __construct(
        private DesignAgentClient $client,
    ) {}

    public function classify(array $payload): InvokeClassification
    {
        try {
            $response = $this->client->send($payload);
        } catch (DesignAgentResponseTooLargeException) {
            return InvokeClassification::unknown(200);
        } catch (ConnectionException $exception) {
            throw new RuntimeException('Design Agent could not be reached.', 0, $exception);
        }

        $status = $response->httpStatus;
        $body = $response->body;

        if ($status === 400) {
            return $this->classifyBadRequest($body);
        }

        if ($status === 401 || $status === 403) {
            return InvokeClassification::rejectedOther($status);
        }

        if ($status >= 500) {
            return InvokeClassification::rejectedOther($status);
        }

        if ($status !== 200) {
            return InvokeClassification::rejectedOther($status);
        }

        $decoded = $this->decodeBody($body);
        if ($decoded === null) {
            return InvokeClassification::unknown($status);
        }

        $parsed = DesignAgentSyncResponseRules::parseSuccess($decoded);
        if ($parsed['success'] === null) {
            return InvokeClassification::unknown($status);
        }

        $success = $parsed['success'];
        if ($success->projectId !== ($payload['project_id'] ?? null) || $success->requestId !== ($payload['request_id'] ?? null)) {
            return InvokeClassification::unknown($status);
        }

        $hash = DesignAgentSyncPayloadHasher::hash($success);

        return InvokeClassification::syncCompleted($success, $hash);
    }

    private function classifyBadRequest(mixed $body): InvokeClassification
    {
        $decoded = $this->decodeBody($body);
        if ($decoded instanceof stdClass && ($decoded->error_code ?? null) === 'invalid_input') {
            $details = null;
            if (isset($decoded->details) && is_array($decoded->details)) {
                $details = $decoded->details;
            } elseif (isset($decoded->details) && $decoded->details instanceof stdClass) {
                $details = json_decode(json_encode($decoded->details, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
            }

            $message = is_string($decoded->message ?? null) ? $decoded->message : null;

            return InvokeClassification::rejected400($message, is_array($details) ? $details : null);
        }

        return InvokeClassification::rejectedOther(400);
    }

    private function decodeBody(mixed $body): ?stdClass
    {
        if ($body instanceof stdClass) {
            return $body;
        }

        if (! is_array($body)) {
            return null;
        }

        if (! array_is_list($body)) {
            return json_decode(json_encode($body, JSON_THROW_ON_ERROR), false, 512, JSON_THROW_ON_ERROR);
        }

        try {
            $encoded = json_encode($body, JSON_THROW_ON_ERROR);
            $decoded = json_decode($encoded, false, 512, JSON_THROW_ON_ERROR);

            return $decoded instanceof stdClass ? $decoded : null;
        } catch (JsonException) {
            return null;
        }
    }
}