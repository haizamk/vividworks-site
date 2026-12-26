<?php

namespace App\Support;

/**
 * Resolve verified reverse-proxy IPs/CIDRs while rejecting wildcards (K1-F5).
 */
final class TrustedProxyConfig
{
    /**
     * Verified proxy peers:
     * - 127.0.0.1: local loopback / Nginx fastcgi
     * - 172.18.0.0/16: ag-vm100 vividworks-api-docker_default (gw 172.18.0.1)
     * - 10.0.1.0/24: ag-coolify coolify network (Traefik 10.0.1.6)
     *
     * @var list<string>
     */
    public const DEFAULT_PROXIES = [
        '127.0.0.1',
        '172.18.0.0/16',
        '10.0.1.0/24',
    ];

    /**
     * @return list<string>
     */
    public static function resolve(mixed $configured): array
    {
        if ($configured === null) {
            return self::DEFAULT_PROXIES;
        }

        $raw = trim((string) $configured);
        if ($raw === '') {
            return self::DEFAULT_PROXIES;
        }

        $valid = [];
        foreach (explode(',', $raw) as $entry) {
            $candidate = trim($entry);
            if ($candidate === '' || $candidate === '*' || $candidate === '**') {
                continue;
            }

            if (self::isValidIpOrCidr($candidate)) {
                $valid[$candidate] = $candidate;
            }
        }

        if ($valid === []) {
            return ['127.0.0.1'];
        }

        return array_values($valid);
    }

    public static function isValidIpOrCidr(string $value): bool
    {
        if (filter_var($value, FILTER_VALIDATE_IP) !== false) {
            return true;
        }

        if (! str_contains($value, '/')) {
            return false;
        }

        $parts = explode('/', $value);
        if (count($parts) !== 2) {
            return false;
        }

        [$ip, $prefix] = $parts;
        if ($prefix === '' || ! ctype_digit($prefix)) {
            return false;
        }

        $bits = (int) $prefix;
        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4) !== false) {
            return $bits >= 0 && $bits <= 32;
        }

        if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) !== false) {
            return $bits >= 0 && $bits <= 128;
        }

        return false;
    }
}
