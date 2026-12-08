<?php

namespace Tests\Concerns;

use Illuminate\Support\Facades\Http;

/**
 * Records the timeout option the Laravel HTTP client supplies to its transport.
 *
 * HttpDesignAgentClient calls PendingRequest::timeout(), which writes the
 * Guzzle option key "timeout". Client::request() passes that options array
 * into the handler stack. Http::fake() stands in for the transport handler
 * and invokes the callback with the same array as its second argument.
 * This trait stores options['timeout'] from that callback.
 *
 * It does not read request attributes. Laravel's own client default is 30
 * seconds, so an assertion against the configured value fails when timeout()
 * is removed or given a different number.
 */
trait CapturesHttpTransportTimeout
{
    protected int|float|null $capturedHttpTransportTimeout = null;

    protected function fakeHttpCapturingTransportTimeout(mixed $response): void
    {
        Http::fake(function ($request, array $options) use ($response) {
            $this->capturedHttpTransportTimeout = $options['timeout'] ?? null;

            return $response;
        });
    }
}
