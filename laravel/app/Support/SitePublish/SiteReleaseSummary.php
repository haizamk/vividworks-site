<?php

namespace App\Support\SitePublish;

use App\Models\SiteRelease;
use Illuminate\Support\Collection;

final class SiteReleaseSummary
{
    /**
     * @return list<array<string, mixed>>
     */
    public static function mapMany(Collection $releases, ?string $activeReleaseId): array
    {
        return $releases->map(fn (SiteRelease $release) => self::map($release, $activeReleaseId))->values()->all();
    }

    /**
     * @return array<string, mixed>
     */
    public static function map(SiteRelease $release, ?string $activeReleaseId): array
    {
        return [
            'release_id' => $release->id,
            'generation_id' => $release->generation_id,
            'project_id' => $release->project_id,
            'output_sha256' => $release->output_sha256,
            'created_at' => $release->created_at?->toIso8601String(),
            'is_active' => $activeReleaseId !== null && $release->id === $activeReleaseId,
            'urls' => [
                'entry_url' => url("/api/site-releases/{$release->id}/pages/index.html"),
            ],
        ];
    }
}