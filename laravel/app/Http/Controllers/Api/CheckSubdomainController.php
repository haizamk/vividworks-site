<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SitePublication;
use App\Support\SitePublish\SitePublishHost;
use App\Support\SitePublish\SitePublishSlug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CheckSubdomainController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $rawSlug = strtolower(trim((string) $request->query('slug', '')));
        $projectId = trim((string) $request->query('project_id', ''));

        if ($rawSlug === '' || strlen($rawSlug) < 3) {
            return response()->json([
                'slug' => $rawSlug,
                'available' => false,
                'reason' => 'invalid_format',
                'message' => 'Subdomain sekurang-kurangnya 3 aksara.',
            ]);
        }

        if (! preg_match('/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $rawSlug) || strlen($rawSlug) > 63) {
            return response()->json([
                'slug' => $rawSlug,
                'available' => false,
                'reason' => 'invalid_format',
                'message' => 'Hanya huruf kecil (a-z), nombor (0-9) dan tanda sempang (-) dibenarkan.',
            ]);
        }

        $normalized = SitePublishSlug::normalize($rawSlug);
        if ($normalized === null) {
            return response()->json([
                'slug' => $rawSlug,
                'available' => false,
                'reason' => 'reserved',
                'message' => "Subdomain '{$rawSlug}' dikhaskan untuk kegunaan sistem.",
            ]);
        }

        $effectiveSlug = SitePublishSlug::withPublicationPrefix($normalized);
        $parentHost = SitePublishHost::parentHost();

        $query = SitePublication::query()
            ->where('parent_host', $parentHost)
            ->where('slug', $effectiveSlug);

        if ($projectId !== '') {
            $query->where('project_id', '!=', $projectId);
        }

        $taken = $query->exists();

        return response()->json([
            'slug' => $normalized,
            'effective_slug' => $effectiveSlug,
            'available' => ! $taken,
            'reason' => $taken ? 'taken' : 'available',
            'url' => "https://{$effectiveSlug}.{$parentHost}",
            'message' => $taken
                ? 'Subdomain ini telah digunakan. Sila pilih nama lain.'
                : 'Subdomain tersedia',
        ]);
    }
}
