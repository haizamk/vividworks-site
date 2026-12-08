<?php

namespace App\Support\DesignAgent;

/**
 * Resolved HTTP limits for the synchronous Design Agent client.
 */
final class DesignAgentHttpLimits
{
    public static function timeoutSeconds(): int
    {
        return max(1, (int) config('services.vividai.design_agent_timeout', 120));
    }

    public static function maxResponseBytes(): int
    {
        return max(1, (int) config('services.vividai.design_agent_max_response_bytes', 20 * 1024));
    }
}