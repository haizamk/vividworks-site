<?php

namespace App\Services\Hosting\Bandwidth;

/**
 * Classifies Cloudflare cacheStatus values into diagnostic hit/miss buckets
 * while ensuring official bytes_sent = SUM(edgeResponseBytes) is counted ONCE only.
 */
final class CacheStatusClassifier
{
    /** @var list<string> */
    private const HIT_STATUSES = ['hit', 'revalidated', 'stale'];

    /** @var list<string> */
    private const MISS_STATUSES = ['miss', 'none', 'dynamic', 'expired', 'bypass', 'updating'];

    /**
     * @return 'hit'|'miss'|'unknown'
     */
    public static function classify(?string $rawStatus): string
    {
        $status = strtolower(trim((string) $rawStatus));
        if ($status === '') {
            return 'unknown';
        }

        if (in_array($status, self::HIT_STATUSES, true)) {
            return 'hit';
        }

        if (in_array($status, self::MISS_STATUSES, true)) {
            return 'miss';
        }

        return 'unknown';
    }
}
