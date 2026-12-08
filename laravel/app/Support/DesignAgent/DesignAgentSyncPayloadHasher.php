<?php

namespace App\Support\DesignAgent;

use stdClass;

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

        return hash('sha256', json_encode(self::normalize($payload), JSON_THROW_ON_ERROR));
    }

    private static function normalize(mixed $value): mixed
    {
        if ($value instanceof stdClass) {
            return self::normalize((array) $value);
        }

        if (! is_array($value)) {
            return $value;
        }

        if (array_is_list($value)) {
            $normalized = [];
            foreach ($value as $entry) {
                $normalized[] = self::normalize($entry);
            }

            return $normalized;
        }

        $normalized = [];
        foreach ($value as $key => $entry) {
            $normalized[$key] = self::normalize($entry);
        }
        ksort($normalized);

        return $normalized;
    }
}