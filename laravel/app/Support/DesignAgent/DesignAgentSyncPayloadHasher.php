<?php

namespace App\Support\DesignAgent;

/**
 * Stable hash for idempotent synchronous invoke completion.
 */
final class DesignAgentSyncPayloadHasher
{
    public static function hash(DesignAgentSyncSuccess $success): string
    {
        $payload = [
            'media_allowlist' => $success->mediaAllowlist,
            'package' => $success->package,
            'project_id' => $success->projectId,
            'request_id' => $success->requestId,
            'revision_metadata' => $success->revisionMetadata,
            'schema_version' => '1.1',
            'sitespec' => $success->sitespec,
            'status' => 'ok',
        ];

        return hash('sha256', self::canonicalize($payload));
    }

    /**
     * @param  array<string, mixed>  $value
     */
    private static function canonicalize(array $value): string
    {
        self::ksortRecursive($value);

        return json_encode($value, JSON_THROW_ON_ERROR);
    }

    /**
     * @param  array<string, mixed>  $value
     */
    private static function ksortRecursive(array &$value): void
    {
        ksort($value);
        foreach ($value as &$entry) {
            if (is_array($entry)) {
                self::ksortRecursive($entry);
            }
        }
    }
}