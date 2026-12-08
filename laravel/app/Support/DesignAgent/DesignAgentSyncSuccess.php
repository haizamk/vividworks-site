<?php

namespace App\Support\DesignAgent;

use stdClass;

/**
 * Validated synchronous W1 success payload (no job_id).
 */
final class DesignAgentSyncSuccess
{
    /**
     * @param  list<string>  $mediaAllowlist
     */
    public function __construct(
        public string $projectId,
        public string $requestId,
        public string $package,
        public stdClass $sitespec,
        public array $mediaAllowlist,
        public stdClass $revisionMetadata,
    ) {}
}