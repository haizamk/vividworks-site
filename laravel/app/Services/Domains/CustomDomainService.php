<?php

namespace App\Services\Domains;

use App\Models\TenantCustomDomain;
use App\Services\Commerce\CommerceEntitlementService;
use Carbon\CarbonImmutable;

final class CustomDomainService
{
    /**
     * Common multi-label public suffixes (especially Malaysian .my SLDs).
     *
     * @var list<string>
     */
    private const MULTI_LABEL_SUFFIXES = [
        'com.my',
        'net.my',
        'org.my',
        'edu.my',
        'gov.my',
        'mil.my',
        'name.my',
        'co.uk',
        'org.uk',
        'com.sg',
        'com.au',
        'co.id',
    ];

    public function __construct(
        private readonly CommerceEntitlementService $entitlements,
    ) {}

    public function resolvePlanCode(string $tenantId): string
    {
        return $this->entitlements->resolvePlanCode($tenantId);
    }

    /**
     * @return array{max_subdomains: int, max_custom_domains: int}
     */
    public function limitsForPlan(string $planCode): array
    {
        $key = strtolower(trim($planCode));
        $subMap = (array) config('domains.max_subdomains_by_plan', []);
        $customMap = (array) config('domains.max_custom_domains_by_plan', []);

        return [
            'max_subdomains' => max(1, (int) ($subMap[$key] ?? 1)),
            'max_custom_domains' => max(0, (int) ($customMap[$key] ?? 0)),
        ];
    }

    public function normalizeDomain(string $raw): ?string
    {
        $value = strtolower(trim($raw));
        if ($value === '') {
            return null;
        }

        $value = preg_replace('#^https?://#i', '', $value) ?? $value;
        $value = explode('/', $value, 2)[0];
        $value = explode('?', $value, 2)[0];
        $value = explode('#', $value, 2)[0];
        $value = explode(':', $value, 2)[0];
        $value = trim($value, ". \t\n\r\0\x0B");

        if ($value === '' || strlen($value) > 253) {
            return null;
        }

        // Reject raw IP addresses & localhost
        if ($value === 'localhost' || filter_var($value, FILTER_VALIDATE_IP) !== false) {
            return null;
        }

        // Reject GOSME / VividWorks reserved zones
        foreach (['gosme.my', 'vividworks.my'] as $reservedZone) {
            if ($value === $reservedZone || str_ends_with($value, '.'.$reservedZone)) {
                return null;
            }
        }

        if (preg_match('/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $value) !== 1) {
            return null;
        }

        return $value;
    }

    public function isApexDomain(string $domain): bool
    {
        $lower = strtolower(trim($domain, '.'));
        $labels = explode('.', $lower);
        $count = count($labels);
        if ($count <= 2) {
            return true;
        }
        if ($count === 3) {
            $lastTwo = $labels[1].'.'.$labels[2];
            if (in_array($lastTwo, self::MULTI_LABEL_SUFFIXES, true)) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return list<array{type: string, host: string, value: string, ttl: string, required: bool, note: string}>
     */
    public function dnsInstructionsFor(TenantCustomDomain $record): array
    {
        $targetIp = (string) config('domains.target_ip', '51.79.170.224');
        $targetCname = (string) config('domains.target_cname', 'custom.gosme.my');
        $isApex = $this->isApexDomain($record->domain);

        if ($isApex) {
            $records = [
                [
                    'type' => 'A',
                    'host' => '@',
                    'value' => $targetIp,
                    'ttl' => 'Auto',
                    'required' => true,
                    'note' => $record->dns_provider === 'cloudflare'
                        ? 'Halakan domain utama ke pelayan GOSME. Anda boleh guna DNS only (awan kelabu) semasa pengesahan pertama.'
                        : 'Halakan domain utama (@) terus ke IP pelayan GOSME.',
                ],
                [
                    'type' => 'CNAME',
                    'host' => 'www',
                    'value' => $targetCname,
                    'ttl' => 'Auto',
                    'required' => false,
                    'note' => 'Pilihan disyorkan supaya www.'.$record->domain.' turut berfungsi automatik.',
                ],
            ];
        } else {
            $parts = explode('.', $record->domain);
            $hostLabel = $parts[0] ?? $record->domain;
            $records = [
                [
                    'type' => 'CNAME',
                    'host' => $hostLabel,
                    'value' => $targetCname,
                    'ttl' => 'Auto',
                    'required' => true,
                    'note' => $record->dns_provider === 'cloudflare'
                        ? 'Guna DNS only (awan kelabu) semasa pengesahan SSL pertama.'
                        : 'Halakan subdomain ini kepada sasaran CNAME GOSME.',
                ],
            ];
        }

        $records[] = [
            'type' => 'TXT',
            'host' => '_gosme-verify'.($isApex ? '' : '.'.explode('.', $record->domain)[0]),
            'value' => $record->verification_token,
            'ttl' => 'Auto',
            'required' => false,
            'note' => $record->dns_provider === 'cloudflare'
                ? 'Diperlukan jika anda mengaktifkan awan oren (Proxy Cloudflare) supaya pengesahan pemilikan berjaya.'
                : 'Pilihan tambahan untuk pengesahan pemilikan domain.',
        ];

        return $records;
    }

    public function verifyDns(TenantCustomDomain $record): TenantCustomDomain
    {
        $domain = strtolower(trim($record->domain));
        $targetIp = trim((string) config('domains.target_ip', '51.79.170.224'));
        $targetCname = strtolower(trim((string) config('domains.target_cname', 'custom.gosme.my'), '.'));
        $isApex = $this->isApexDomain($domain);

        $observedA = [];
        $observedCname = [];
        $observedTxt = [];

        $aRecords = @dns_get_record($domain, DNS_A);
        if (is_array($aRecords)) {
            foreach ($aRecords as $row) {
                if (isset($row['ip']) && is_string($row['ip'])) {
                    $observedA[] = $row['ip'];
                }
            }
        }

        $cnameRecords = @dns_get_record($domain, DNS_CNAME);
        if (is_array($cnameRecords)) {
            foreach ($cnameRecords as $row) {
                if (isset($row['target']) && is_string($row['target'])) {
                    $target = strtolower(trim($row['target'], '.'));
                    $observedCname[] = $target;

                    // Also resolve A records of CNAME target
                    $targetARecords = @dns_get_record($target, DNS_A);
                    if (is_array($targetARecords)) {
                        foreach ($targetARecords as $tar) {
                            if (isset($tar['ip']) && is_string($tar['ip']) && ! in_array($tar['ip'], $observedA, true)) {
                                $observedA[] = $tar['ip'];
                            }
                        }
                    }
                }
            }
        }

        $txtHost = '_gosme-verify.'.$domain;
        $txtRecords = @dns_get_record($txtHost, DNS_TXT);
        if (is_array($txtRecords)) {
            foreach ($txtRecords as $row) {
                if (isset($row['txt']) && is_string($row['txt'])) {
                    $observedTxt[] = $row['txt'];
                }
            }
        }

        $matchedBy = null;
        if (in_array($targetIp, $observedA, true)) {
            $matchedBy = 'a_record';
        } elseif (in_array($targetCname, $observedCname, true)) {
            $matchedBy = 'cname';
        } elseif (
            $record->dns_provider === 'cloudflare'
            && $observedA !== []
            && $this->txtContainsToken($observedTxt, $record->verification_token)
        ) {
            $matchedBy = 'cloudflare_txt';
        }

        $verified = $matchedBy !== null;
        $now = CarbonImmutable::now('UTC');

        $message = match ($matchedBy) {
            'a_record' => "Rekod A disahkan ({$targetIp}). Domain aktif dan sijil SSL diuruskan secara automatik.",
            'cname' => "Rekod CNAME disahkan ({$targetCname}). Domain aktif dan sijil SSL diuruskan secara automatik.",
            'cloudflare_txt' => 'Pemilikan Cloudflare disahkan melalui rekod TXT. Domain aktif dan sijil SSL sedia digunakan.',
            default => $isApex
                ? "Rekod DNS belum dikesan menghala ke {$targetIp}. Sila kemas kini rekod A (@) di pendaftar anda dan tunggu propagasi (5 minit – 24 jam)."
                : "Rekod CNAME belum dikesan menghala ke {$targetCname}. Sila kemas kini rekod DNS anda dan cuba semak semula.",
        };

        $record->last_dns_check_json = [
            'verified' => $verified,
            'matched_by' => $matchedBy,
            'observed_a' => array_values(array_unique($observedA)),
            'observed_cname' => array_values(array_unique($observedCname)),
            'observed_txt' => array_values(array_unique($observedTxt)),
            'checked_at' => $now->toIso8601String(),
            'message' => $message,
        ];
        $record->last_checked_at = $now;

        if ($verified) {
            $record->status = 'active';
            $record->ssl_status = 'active';
            if ($record->verified_at === null) {
                $record->verified_at = $now;
            }
        } else {
            $record->status = 'pending_dns';
            $record->ssl_status = 'pending';
        }

        $record->save();

        return $record->fresh() ?? $record;
    }

    /**
     * @param  list<string>  $txtValues
     */
    private function txtContainsToken(array $txtValues, string $token): bool
    {
        foreach ($txtValues as $value) {
            if (str_contains($value, $token)) {
                return true;
            }
        }

        return false;
    }
}
