<?php

namespace App\Support\SitePublish\Cloudflare;

use App\Models\SitePublication;
use App\Models\SiteRelease;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Best-effort Cloudflare mirror + KV index (Phase B). Does not roll back local publish on failure unless strict.
 */
final class SitePublishDeliveryCoordinator
{
    public function __construct(
        private SiteReleaseR2Mirror $r2Mirror,
        private SitePublishKvIndex $kvIndex,
    ) {}

    public function afterReleaseCreated(SiteRelease $release): void
    {
        if (! CloudflarePublishDeliveryConfig::enabled()) {
            return;
        }

        try {
            $this->r2Mirror->mirrorIfEnabled($release);
        } catch (Throwable $exception) {
            Log::warning('site_publish.r2_mirror_failed', [
                'release_id' => $release->id,
                'message' => $exception->getMessage(),
            ]);
            if ((bool) config('site-publishing.r2.strict', false)) {
                throw $exception;
            }
        }
    }

    public function afterPublicationChanged(SitePublication $publication): void
    {
        if (! CloudflarePublishDeliveryConfig::enabled()) {
            return;
        }

        try {
            if ($publication->active_release_id === null) {
                $this->kvIndex->removeIfEnabled($publication);
            } else {
                $publication->loadMissing('activeRelease');
                $this->kvIndex->syncIfEnabled($publication);
            }
        } catch (Throwable $exception) {
            Log::warning('site_publish.kv_sync_failed', [
                'project_id' => $publication->project_id,
                'slug' => $publication->slug,
                'message' => $exception->getMessage(),
            ]);
            if ((bool) config('site-publishing.kv.strict', false)) {
                throw $exception;
            }
        }
    }
}