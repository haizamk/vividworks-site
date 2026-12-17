<?php
// pragma: allowlist secret

namespace App\Support\Platform;

/**
 * Server-side allowlist for SUPPORT audit visibility (OQ-3).
 */
final class PlatformAuditFilter
{
    /**
     * @return list<string>
     */
    public static function supportAllowlist(): array
    {
        return [
            'inquiry.viewed',
            'inquiry.exported',
            'support.customer.viewed',
            'support.tenant.viewed',
            'support.project.viewed',
        ];
    }

    public static function isSupportAllowlisted(string $action): bool
    {
        return in_array($action, self::supportAllowlist(), true);
    }

    /**
     * @param  list<string>  $requestedActions
     * @return list<string>
     */
    public static function resolveSupportActionFilters(array $requestedActions): array
    {
        $allowed = [];
        foreach ($requestedActions as $action) {
            if (is_string($action) && self::isSupportAllowlisted($action)) {
                $allowed[] = $action;
            }
        }

        return array_values(array_unique($allowed));
    }
}