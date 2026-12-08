<?php

namespace App\Support\DesignAgent;

/**
 * Whether Laravel may forward invoke payloads to the Design Agent webhook.
 */
final class DesignAgentInvokeConfiguration
{
    public static function isForwardingEnabled(): bool
    {
        $url = trim((string) config('services.vividai.design_agent_url'));
        $header = trim((string) config('services.vividai.design_agent_header'));
        $token = (string) config('services.vividai.design_agent_token');

        return $url !== '' && $header !== '' && $token !== '';
    }
}