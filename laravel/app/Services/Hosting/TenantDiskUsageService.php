<?php

namespace App\Services\Hosting;

use App\Models\SiteRelease;
use App\Models\Tenant;
use App\Models\TenantHostingUsage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;

final class TenantDiskUsageService
{
    public function measureDirectoryBytes(string $absoluteDirectory): int
    {
        if (! is_dir($absoluteDirectory)) {
            return 0;
        }

        $total = 0;
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($absoluteDirectory, RecursiveDirectoryIterator::SKIP_DOTS),
        );

        foreach ($iterator as $file) {
            if ($file->isFile()) {
                $size = $file->getSize();
                if ($size !== false && $size > 0) {
                    $total += (int) $size;
                }
            }
        }

        return $total;
    }

    public function measureStoragePrefixBytes(string $storagePrefix): int
    {
        $diskName = (string) config('sitespec-renderer.output_disk', 'local');
        $disk = Storage::disk($diskName);
        $prefix = trim($storagePrefix, '/');

        if ($prefix === '') {
            return 0;
        }

        $absolute = $disk->path($prefix);
        if (is_dir($absolute)) {
            return $this->measureDirectoryBytes($absolute);
        }

        $total = 0;
        foreach ($disk->allFiles($prefix) as $file) {
            $size = $disk->size($file);
            if ($size > 0) {
                $total += (int) $size;
            }
        }

        return $total;
    }

    /**
     * Atomically apply a byte delta (+upload/create, -delete, or new-old replace)
     * for a tenant, flooring disk_used_bytes at 0.
     */
    public function applyDiskDelta(string $tenantId, int $deltaBytes): ?TenantHostingUsage
    {
        if (! Schema::hasTable('tenant_hosting_usage')) {
            return null;
        }

        return DB::transaction(function () use ($tenantId, $deltaBytes): TenantHostingUsage {
            $row = TenantHostingUsage::query()->lockForUpdate()->find($tenantId);
            if ($row === null) {
                $row = TenantHostingUsage::query()->create([
                    'tenant_id' => $tenantId,
                    'disk_used_bytes' => max(0, $deltaBytes),
                    'disk_releases_bytes' => max(0, $deltaBytes),
                    'disk_media_bytes' => 0,
                    'disk_reconciled_at' => null,
                ]);

                return $row;
            }

            $nextReleases = max(0, (int) $row->disk_releases_bytes + $deltaBytes);
            $nextTotal = max(0, $nextReleases + (int) $row->disk_media_bytes);

            $row->forceFill([
                'disk_releases_bytes' => $nextReleases,
                'disk_used_bytes' => $nextTotal,
            ])->save();

            return $row;
        });
    }

    /**
     * Recompute actual disk usage from SiteRelease storage prefixes (+ MediaAsset if table exists).
     */
    public function reconcileTenant(string $tenantId): TenantHostingUsage
    {
        $releasesBytes = 0;
        $hasTotalBytesCol = Schema::hasColumn('site_releases', 'total_bytes');

        $releases = SiteRelease::query()
            ->where('tenant_id', $tenantId)
            ->get();

        foreach ($releases as $release) {
            $bytes = $this->measureStoragePrefixBytes((string) $release->storage_prefix);
            $releasesBytes += $bytes;

            if ($hasTotalBytesCol && (int) ($release->total_bytes ?? -1) !== $bytes) {
                $release->forceFill(['total_bytes' => $bytes])->save();
            }
        }

        $mediaBytes = 0;
        if (Schema::hasTable('media_assets') && Schema::hasColumn('media_assets', 'size_bytes')) {
            $mediaBytes = (int) DB::table('media_assets')
                ->where('tenant_id', $tenantId)
                ->where('is_shared_library', false)
                ->sum('size_bytes');
        }

        return DB::transaction(function () use ($tenantId, $releasesBytes, $mediaBytes): TenantHostingUsage {
            $row = TenantHostingUsage::query()->lockForUpdate()->find($tenantId);
            if ($row === null) {
                $row = new TenantHostingUsage(['tenant_id' => $tenantId]);
            }

            $row->forceFill([
                'disk_releases_bytes' => max(0, $releasesBytes),
                'disk_media_bytes' => max(0, $mediaBytes),
                'disk_used_bytes' => max(0, $releasesBytes + $mediaBytes),
                'disk_reconciled_at' => now(),
            ])->save();

            return $row;
        });
    }

    public function reconcileAll(): int
    {
        $count = 0;
        Tenant::query()->select(['id'])->chunkById(100, function ($tenants) use (&$count): void {
            foreach ($tenants as $tenant) {
                $this->reconcileTenant((string) $tenant->id);
                $count++;
            }
        });

        return $count;
    }
}
