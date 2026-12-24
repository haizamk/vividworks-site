<?php

namespace App\Services\Hosting\Bandwidth;

use App\Models\SitePublication;

final class HostnameTenantMapper
{
    /** @var list<string> */
    private const RESERVED_SLUGS = [
        'api', 'app', 'admin', 'studio', 'auth', 'login', 'register',
        'billing', 'dashboard', 'account', 'support', 'status', 'www',
        'm', 'staging', 'preview', 'sites', 'sites-staging', 'mail',
        'panel', 'cdn', 'static', 'health', 'webhook', 'webhooks',
        'callback', 'coolify', 'n8n', 'gosme',
    ];

    public static function normalizeHostname(?string $rawHost): string
    {
        $host = strtolower(trim((string) $rawHost));
        $host = rtrim($host, '.');

        return preg_replace('/:\d+$/', '', $host) ?? $host;
    }

    /**
     * Map a normalized customer hostname strictly to an active SitePublication
     * matching parent_host = gosme.my (never guessing, never matching slug alone).
     *
     * @return array{mapped: bool, hostname: string, tenant_id: string|null, project_id: string|null, slug: string|null, reason: string}
     */
    public function resolve(string $rawHost): array
    {
        $hostname = self::normalizeHostname($rawHost);
        $parentHost = strtolower(trim((string) config('hosting-usage.parent_host', 'gosme.my')));
        $stagingPrefix = strtolower(trim((string) config('hosting-usage.staging_slug_prefix', 'demo-')));

        if ($hostname === '') {
            return $this->unmapped($hostname, 'empty_hostname');
        }

        if ($hostname === $parentHost) {
            return $this->unmapped($hostname, 'apex_host');
        }

        $suffix = '.'.$parentHost;
        if (! str_ends_with($hostname, $suffix)) {
            return $this->unmapped($hostname, 'foreign_parent_host');
        }

        $slug = substr($hostname, 0, -strlen($suffix));
        if ($slug === '' || str_contains($slug, '.')) {
            return $this->unmapped($hostname, 'invalid_subdomain_depth');
        }

        if ($stagingPrefix !== '' && str_starts_with($slug, $stagingPrefix)) {
            return $this->unmapped($hostname, 'staging_prefix_excluded');
        }

        $reserved = array_unique(array_merge(
            self::RESERVED_SLUGS,
            array_map('strtolower', (array) config('site-publishing.reserved_slugs', [])),
        ));

        if (in_array($slug, $reserved, true)) {
            return $this->unmapped($hostname, 'reserved_subdomain');
        }

        $matches = SitePublication::query()
            ->where('parent_host', $parentHost)
            ->where('slug', $slug)
            ->whereNotNull('active_release_id')
            ->get(['tenant_id', 'project_id', 'slug']);

        if ($matches->isEmpty()) {
            return $this->unmapped($hostname, 'no_active_publication');
        }

        if ($matches->count() > 1) {
            return $this->unmapped($hostname, 'ambiguous_publication_mapping');
        }

        $pub = $matches->first();

        return [
            'mapped' => true,
            'hostname' => $hostname,
            'tenant_id' => (string) $pub->tenant_id,
            'project_id' => (string) $pub->project_id,
            'slug' => (string) $pub->slug,
            'reason' => 'active_publication',
        ];
    }

    /**
     * @return array{mapped: false, hostname: string, tenant_id: null, project_id: null, slug: null, reason: string}
     */
    private function unmapped(string $hostname, string $reason): array
    {
        return [
            'mapped' => false,
            'hostname' => $hostname,
            'tenant_id' => null,
            'project_id' => null,
            'slug' => null,
            'reason' => $reason,
        ];
    }
}
