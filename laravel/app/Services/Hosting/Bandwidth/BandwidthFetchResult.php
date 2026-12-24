<?php

namespace App\Services\Hosting\Bandwidth;

final readonly class BandwidthFetchResult
{
    /**
     * @param  'OK'|'INCOMPLETE'|'FAILED'|'MISSING_CONFIG'  $status
     * @param  list<array{hostname: string, cache_status: string, edge_response_bytes: int, count: int}>  $rows
     */
    public function __construct(
        public string $status,
        public array $rows = [],
        public bool $truncated = false,
        public ?string $errorMessage = null,
    ) {}

    public function isComplete(): bool
    {
        return $this->status === 'OK' && ! $this->truncated;
    }
}
