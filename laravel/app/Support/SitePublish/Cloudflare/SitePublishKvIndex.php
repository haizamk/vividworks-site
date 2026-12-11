<?php

namespace App\Support\SitePublish\Cloudflare;

use App\Models\SitePublication;
use App\Models\SiteRelease;
use Illuminate\Support\Carbon;

final class SitePublishKvIndex
{
    public function __construct(
        private CloudflarePublishApiClient $api,
    ) {}

    public function syncIfEnabled(SitePublication $publication): bool
    {
        if (! CloudflarePublishDeliveryConfig::configured()) {
            return false;
        }

        if ($publication->active_release_id === null || $publication->slug === null || $publication->slug === '') {
            $this->removeIfEnabled($publication);

            return true;
        }

        $release = $publication->activeRelease;
        if ($release === null) {
            return false;
        }

        $this->api->putKvValue($this->kvKey($publication), $this->payload($release));

        return true;
    }

    public function removeIfEnabled(SitePublication $publication): bool
    {
        if (! CloudflarePublishDeliveryConfig::configured()) {
            return false;
        }

        if ($publication->slug === null || $publication->slug === '') {
            return false;
        }

        $this->api->deleteKvValue($this->kvKey($publication));

        return true;
    }

    private function kvKey(SitePublication $publication): string
    {
        return sprintf(
            'pub:%s:%s',
            strtolower($publication->parent_host),
            $publication->slug,
        );
    }

    /**
     * @return array{release_id: string, output_sha256: string, updated_at: string}
     */
    private function payload(SiteRelease $release): array
    {
        return [
            'release_id' => $release->id,
            'output_sha256' => $release->output_sha256,
            'updated_at' => Carbon::now()->utc()->toIso8601String(),
        ];
    }
}