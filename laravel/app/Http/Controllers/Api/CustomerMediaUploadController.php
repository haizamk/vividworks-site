<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AiRouting\GeneratedImage;
use App\Models\CustomerMediaUpload;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TenantMembership;
use App\Services\Hosting\HostingQuotaResolver;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\Cloudflare\CloudflarePublishApiClient;
use App\Support\SitePublish\Cloudflare\CloudflarePublishDeliveryConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class CustomerMediaUploadController extends Controller
{
    private const ALLOWED_IMAGE_MIME_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    private const MAX_IMAGE_BYTES = 5_242_880; // 5 MB

    private const MAX_VIDEO_BYTES = 26_214_400; // 25 MB

    private const DEFAULT_FOLDERS = ['Umum', 'Logo', 'Hero', 'Produk', 'Video'];

    /**
     * @var list<string>
     */
    private const ALLOWED_VIDEO_HOSTS = [
        'youtube.com',
        'www.youtube.com',
        'm.youtube.com',
        'youtu.be',
        'www.youtube-nocookie.com',
        'tiktok.com',
        'www.tiktok.com',
        'm.tiktok.com',
        'facebook.com',
        'www.facebook.com',
        'm.facebook.com',
        'fb.watch',
        'vimeo.com',
        'player.vimeo.com',
        'assets.gosme.my',
    ];

    public function index(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        HostingQuotaResolver $quotaResolver,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $planMeta = $this->resolveTenantPlanAndQuota($tenant, $quotaResolver);
        $memberUserIds = $this->tenantMemberUserIds($tenant, (string) $request->user()->id);

        $uploads = CustomerMediaUpload::query()
            ->where('tenant_id', (string) $tenant->id)
            ->orderByDesc('created_at')
            ->limit(250)
            ->get();

        $allItems = [];
        $seenUrls = [];
        $folderSet = [];
        foreach (self::DEFAULT_FOLDERS as $defaultFolder) {
            $folderSet[$defaultFolder] = true;
        }

        $imageCount = 0;
        $videoCount = 0;
        $aiCount = 0;
        $linkCount = 0;
        $usedBytes = 0;

        foreach ($uploads as $asset) {
            $url = (string) $asset->public_url;
            if ($url !== '') {
                $seenUrls[$url] = true;
            }
            $mediaType = $this->normalizeMediaType($asset->media_type ?? 'image');
            $source = $this->normalizeSource($asset->source ?? 'upload');
            $folder = $this->normalizeFolder($asset->folder ?? 'Umum');
            $folderSet[$folder] = true;
            $size = max(0, (int) $asset->size_bytes);
            $usedBytes += $size;

            if ($mediaType === 'video') {
                $videoCount++;
            } elseif ($mediaType === 'video_link') {
                $linkCount++;
            } else {
                $imageCount++;
            }
            if ($source === 'ai_generated') {
                $aiCount++;
            }

            $allItems[] = $this->formatUploadItem($asset);
        }

        if (Schema::hasTable('generated_images') && $memberUserIds !== []) {
            $aiImages = GeneratedImage::query()
                ->whereIn('user_id', $memberUserIds)
                ->orderByDesc('created_at')
                ->limit(150)
                ->get();

            foreach ($aiImages as $img) {
                $url = (string) $img->public_url;
                if ($url === '' || isset($seenUrls[$url])) {
                    continue;
                }
                $seenUrls[$url] = true;
                $size = max(0, (int) $img->size_bytes);
                $usedBytes += $size;
                $imageCount++;
                $aiCount++;
                $folderSet['Janaan AI'] = true;

                $alt = trim((string) ($img->alt_text ?? ''));
                $label = $alt !== ''
                    ? mb_substr($alt, 0, 120)
                    : (trim((string) $img->prompt_en) !== ''
                        ? mb_substr(trim((string) $img->prompt_en), 0, 80)
                        : 'Gambar Janaan AI');

                $allItems[] = [
                    'id' => (string) $img->id,
                    'origin' => 'ai_generated',
                    'media_type' => 'image',
                    'source' => 'ai_generated',
                    'folder' => 'Janaan AI',
                    'video_provider' => null,
                    'embed_url' => null,
                    'project_id' => $img->website_id ? (string) $img->website_id : null,
                    'r2_key' => (string) $img->storage_key,
                    'public_url' => $url,
                    'mime_type' => (string) ($img->mime_type ?: 'image/webp'),
                    'size_bytes' => $size,
                    'label' => $label,
                    'created_at' => $img->created_at?->toIso8601String(),
                ];
            }
        }

        usort($allItems, static function (array $a, array $b): int {
            $ta = isset($a['created_at']) && is_string($a['created_at']) ? strtotime($a['created_at']) : 0;
            $tb = isset($b['created_at']) && is_string($b['created_at']) ? strtotime($b['created_at']) : 0;

            return $tb <=> $ta;
        });

        $typeFilter = strtolower(trim((string) $request->query('type', 'all')));
        $folderFilter = trim((string) $request->query('folder', ''));
        $search = mb_strtolower(trim((string) $request->query('search', '')));
        $limit = max(1, min(250, (int) $request->query('limit', 120)));

        $filtered = array_values(array_filter($allItems, static function (array $item) use ($typeFilter, $folderFilter, $search): bool {
            if ($typeFilter !== '' && $typeFilter !== 'all') {
                if ($typeFilter === 'image' && $item['media_type'] !== 'image') {
                    return false;
                }
                if ($typeFilter === 'video' && $item['media_type'] !== 'video') {
                    return false;
                }
                if ($typeFilter === 'link' && $item['media_type'] !== 'video_link') {
                    return false;
                }
                if ($typeFilter === 'ai' && $item['source'] !== 'ai_generated') {
                    return false;
                }
            }
            if ($folderFilter !== '' && mb_strtolower($folderFilter) !== 'semua' && mb_strtolower($folderFilter) !== 'all') {
                if (mb_strtolower((string) $item['folder']) !== mb_strtolower($folderFilter)) {
                    return false;
                }
            }
            if ($search !== '') {
                $haystack = mb_strtolower(implode(' ', [
                    (string) ($item['label'] ?? ''),
                    (string) ($item['folder'] ?? ''),
                    (string) ($item['video_provider'] ?? ''),
                    (string) ($item['public_url'] ?? ''),
                ]));
                if (! str_contains($haystack, $search)) {
                    return false;
                }
            }

            return true;
        }));

        $filtered = array_slice($filtered, 0, $limit);

        return response()->json([
            'ok' => true,
            'data' => $filtered,
            'folders' => array_values(array_keys($folderSet)),
            'summary' => [
                'total_count' => count($allItems),
                'image_count' => $imageCount,
                'video_count' => $videoCount,
                'ai_count' => $aiCount,
                'link_count' => $linkCount,
                'used_bytes' => $usedBytes,
                'quota_bytes' => $planMeta['quota_bytes'],
                'plan_code' => $planMeta['plan_code'],
                'video_upload_allowed' => $planMeta['video_upload_allowed'],
                'max_image_bytes' => self::MAX_IMAGE_BYTES,
                'max_video_bytes' => self::MAX_VIDEO_BYTES,
            ],
        ]);
    }

    public function store(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $projectAuthorizer,
        CloudflarePublishApiClient $r2Client,
        HostingQuotaResolver $quotaResolver,
    ): JsonResponse {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:25600'],
            'project_id' => ['sometimes', 'nullable', 'string', 'max:100'],
            'alt_text' => ['sometimes', 'nullable', 'string', 'max:240'],
            'folder' => ['sometimes', 'nullable', 'string', 'max:80'],
        ]);

        $file = $request->file('file');
        $realPath = $file?->getRealPath();
        if (! $file || ! $realPath || ! is_readable($realPath)) {
            throw ValidationException::withMessages([
                'file' => ['Fail media tidak dapat dibaca.'],
            ]);
        }

        // Detect actual file format using magic bytes (reject SVG/HTML/disguised scripts).
        $detectedMime = null;
        $ext = null;
        $isVideo = false;

        $imageInfo = @getimagesize($realPath);
        $imgMime = is_array($imageInfo) ? strtolower((string) ($imageInfo['mime'] ?? '')) : '';
        if (isset(self::ALLOWED_IMAGE_MIME_EXTENSIONS[$imgMime])) {
            $detectedMime = $imgMime;
            $ext = self::ALLOWED_IMAGE_MIME_EXTENSIONS[$imgMime];
            $isVideo = false;
        } else {
            $handle = @fopen($realPath, 'rb');
            $head = $handle ? (string) @fread($handle, 16) : '';
            if ($handle) {
                @fclose($handle);
            }
            if (strlen($head) >= 8 && substr($head, 4, 4) === 'ftyp') {
                $detectedMime = 'video/mp4';
                $ext = 'mp4';
                $isVideo = true;
            } elseif (strlen($head) >= 4 && substr($head, 0, 4) === "\x1A\x45\xDF\xA3") {
                $detectedMime = 'video/webm';
                $ext = 'webm';
                $isVideo = true;
            }
        }

        if ($detectedMime === null || $ext === null) {
            throw ValidationException::withMessages([
                'file' => ['Hanya gambar (JPG, PNG, WebP) atau video (MP4, WebM) yang sah dibenarkan.'],
            ]);
        }

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $planMeta = $this->resolveTenantPlanAndQuota($tenant, $quotaResolver);

        if ($isVideo && ! $planMeta['video_upload_allowed']) {
            return response()->json([
                'ok' => false,
                'error_code' => 'video_plan_required',
                'message' => 'Muat naik fail video (MP4/WebM) tersedia untuk Pelan Grow, GOSME Suite (Pro) dan Elite. Pelan Starter boleh menggunakan pautan video YouTube, TikTok atau Facebook.',
            ], 403);
        }

        $fileSize = (int) (@filesize($realPath) ?: 0);
        if (! $isVideo && $fileSize > self::MAX_IMAGE_BYTES) {
            throw ValidationException::withMessages([
                'file' => ['Saiz gambar tidak boleh melebihi 5 MB.'],
            ]);
        }
        if ($isVideo && $fileSize > self::MAX_VIDEO_BYTES) {
            throw ValidationException::withMessages([
                'file' => ['Saiz video tidak boleh melebihi 25 MB.'],
            ]);
        }

        if ($planMeta['quota_bytes'] !== null) {
            $currentUsed = $this->currentTenantStorageBytes($tenant, (string) $user->id);
            if (($currentUsed + $fileSize) > $planMeta['quota_bytes']) {
                return response()->json([
                    'ok' => false,
                    'error_code' => 'storage_quota_exceeded',
                    'message' => 'Ruang storan Koleksi Media anda tidak mencukupi untuk fail ini. Padam media lama atau naik taraf pelan.',
                ], 422);
            }
        }

        $rawProjectId = isset($validated['project_id']) ? trim((string) $validated['project_id']) : '';
        if ($rawProjectId !== '') {
            $projectAuthorizer->assertUserOwnsProjectId($user, $rawProjectId);
        }

        if (! CloudflarePublishDeliveryConfig::configured()) {
            return response()->json([
                'ok' => false,
                'message' => 'Storan media R2 tidak dikonfigurasi.',
            ], 503);
        }

        $bytes = @file_get_contents($realPath);
        if ($bytes === false || $bytes === '') {
            throw ValidationException::withMessages([
                'file' => ['Fail media kosong atau rosak.'],
            ]);
        }

        $ym = Carbon::now('UTC')->format('Y/m');
        $segment = $isVideo ? 'videos' : 'images';
        $objectKey = "tenants/{$tenant->id}/media/{$segment}/{$ym}/".Str::uuid().".{$ext}";

        try {
            $r2Client->putR2Object($objectKey, $bytes, $detectedMime);
        } catch (Throwable) {
            return response()->json([
                'ok' => false,
                'message' => 'Gagal memuat naik media ke storan. Sila cuba sebentar lagi.',
            ], 502);
        }

        $publicBase = rtrim((string) config('ai-routing.r2_public_base_url', 'https://assets.gosme.my'), '/');
        $publicUrl = $publicBase.'/'.$objectKey;
        $altText = isset($validated['alt_text']) ? trim((string) $validated['alt_text']) : '';
        $originalName = pathinfo((string) $file->getClientOriginalName(), PATHINFO_FILENAME);
        $defaultLabel = $isVideo ? 'Video muat naik' : 'Gambar muat naik';
        $safeLabel = trim((string) preg_replace('/\s+/', ' ', mb_substr($altText !== '' ? $altText : $originalName, 0, 120)));
        if ($safeLabel === '') {
            $safeLabel = $defaultLabel;
        }
        $folder = $this->normalizeFolder($validated['folder'] ?? ($isVideo ? 'Video' : 'Umum'));

        $asset = CustomerMediaUpload::query()->create([
            'tenant_id' => (string) $tenant->id,
            'user_id' => (string) $user->id,
            'project_id' => $rawProjectId !== '' ? $rawProjectId : null,
            'r2_bucket' => CloudflarePublishDeliveryConfig::bucket(),
            'r2_key' => $objectKey,
            'public_url' => $publicUrl,
            'media_type' => $isVideo ? 'video' : 'image',
            'source' => 'upload',
            'folder' => $folder,
            'video_provider' => $isVideo ? 'r2' : null,
            'embed_url' => null,
            'mime_type' => $detectedMime,
            'size_bytes' => strlen($bytes),
            'label' => $safeLabel,
        ]);

        return response()->json([
            'ok' => true,
            'data' => $this->formatUploadItem($asset),
        ], 201);
    }

    public function storeVideoLink(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $projectAuthorizer,
    ): JsonResponse {
        $validated = $request->validate([
            'url' => ['required', 'string', 'max:2000'],
            'label' => ['sometimes', 'nullable', 'string', 'max:240'],
            'folder' => ['sometimes', 'nullable', 'string', 'max:80'],
            'project_id' => ['sometimes', 'nullable', 'string', 'max:100'],
        ]);

        $parsed = $this->parseAndValidateVideoLink((string) $validated['url']);
        if ($parsed === null) {
            throw ValidationException::withMessages([
                'url' => ['Pautan video tidak sah atau sumber tidak dibenarkan. Gunakan pautan HTTPS daripada YouTube, TikTok, Facebook Video, Vimeo, atau assets.gosme.my.'],
            ]);
        }

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $rawProjectId = isset($validated['project_id']) ? trim((string) $validated['project_id']) : '';
        if ($rawProjectId !== '') {
            $projectAuthorizer->assertUserOwnsProjectId($user, $rawProjectId);
        }

        $rawLabel = isset($validated['label']) ? trim((string) $validated['label']) : '';
        $providerLabel = ucfirst($parsed['provider']);
        $safeLabel = $rawLabel !== ''
            ? mb_substr((string) preg_replace('/\s+/', ' ', $rawLabel), 0, 120)
            : "Video {$providerLabel}";
        $folder = $this->normalizeFolder($validated['folder'] ?? 'Video');

        $asset = CustomerMediaUpload::query()->create([
            'tenant_id' => (string) $tenant->id,
            'user_id' => (string) $user->id,
            'project_id' => $rawProjectId !== '' ? $rawProjectId : null,
            'r2_bucket' => null,
            'r2_key' => null,
            'public_url' => $parsed['public_url'],
            'media_type' => 'video_link',
            'source' => 'external_link',
            'folder' => $folder,
            'video_provider' => $parsed['provider'],
            'embed_url' => $parsed['embed_url'],
            'mime_type' => 'text/url',
            'size_bytes' => 0,
            'label' => $safeLabel,
        ]);

        return response()->json([
            'ok' => true,
            'data' => $this->formatUploadItem($asset),
        ], 201);
    }

    public function update(
        Request $request,
        string $id,
        PersonalTenantResolver $tenantResolver,
    ): JsonResponse {
        $validated = $request->validate([
            'label' => ['sometimes', 'string', 'min:1', 'max:240'],
            'folder' => ['sometimes', 'string', 'min:1', 'max:80'],
        ]);

        $tenant = $tenantResolver->requireForUser($request->user());
        $asset = CustomerMediaUpload::query()
            ->where('tenant_id', (string) $tenant->id)
            ->where('id', $id)
            ->first();

        if ($asset === null) {
            return response()->json([
                'ok' => false,
                'message' => 'Aset media tidak dijumpai.',
            ], 404);
        }

        if (isset($validated['label'])) {
            $asset->label = mb_substr(trim((string) preg_replace('/\s+/', ' ', $validated['label'])), 0, 120);
        }
        if (isset($validated['folder'])) {
            $asset->folder = $this->normalizeFolder($validated['folder']);
        }
        $asset->save();

        return response()->json([
            'ok' => true,
            'data' => $this->formatUploadItem($asset),
        ]);
    }

    public function destroy(
        Request $request,
        string $id,
        PersonalTenantResolver $tenantResolver,
        CloudflarePublishApiClient $r2Client,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $origin = strtolower(trim((string) $request->query('origin', 'upload')));

        if ($origin === 'ai_generated') {
            $memberUserIds = $this->tenantMemberUserIds($tenant, (string) $request->user()->id);
            $aiImage = GeneratedImage::query()
                ->whereIn('user_id', $memberUserIds)
                ->where('id', $id)
                ->first();

            if ($aiImage === null) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Gambar janaan AI tidak dijumpai.',
                ], 404);
            }

            $storageKey = trim((string) ($aiImage->storage_key ?? ''));
            $aiImage->delete();
            if ($storageKey !== '' && CloudflarePublishDeliveryConfig::configured()) {
                try {
                    $r2Client->deleteR2Object($storageKey);
                } catch (Throwable) {
                    // Best-effort cleanup of R2 object.
                }
            }

            return response()->json([
                'ok' => true,
                'deleted_id' => (string) $id,
            ]);
        }

        $asset = CustomerMediaUpload::query()
            ->where('tenant_id', (string) $tenant->id)
            ->where('id', $id)
            ->first();

        if ($asset === null) {
            return response()->json([
                'ok' => false,
                'message' => 'Aset media tidak dijumpai.',
            ], 404);
        }

        $r2Key = trim((string) ($asset->r2_key ?? ''));
        $asset->delete();

        if ($r2Key !== '' && CloudflarePublishDeliveryConfig::configured()) {
            try {
                $r2Client->deleteR2Object($r2Key);
            } catch (Throwable) {
                // Best-effort cleanup of R2 object.
            }
        }

        return response()->json([
            'ok' => true,
            'deleted_id' => (string) $id,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUploadItem(CustomerMediaUpload $asset): array
    {
        $mediaType = $this->normalizeMediaType($asset->media_type ?? 'image');

        return [
            'id' => (string) $asset->id,
            'origin' => 'upload',
            'media_type' => $mediaType,
            'source' => $this->normalizeSource($asset->source ?? 'upload'),
            'folder' => $this->normalizeFolder($asset->folder ?? 'Umum'),
            'video_provider' => $asset->video_provider ? (string) $asset->video_provider : null,
            'embed_url' => $asset->embed_url ? (string) $asset->embed_url : null,
            'project_id' => $asset->project_id ? (string) $asset->project_id : null,
            'r2_key' => (string) ($asset->r2_key ?? ''),
            'public_url' => (string) $asset->public_url,
            'mime_type' => (string) ($asset->mime_type ?? ''),
            'size_bytes' => max(0, (int) $asset->size_bytes),
            'label' => trim((string) ($asset->label ?? '')) !== ''
                ? (string) $asset->label
                : ($mediaType === 'video' ? 'Video muat naik' : ($mediaType === 'video_link' ? 'Pautan video' : 'Gambar muat naik')),
            'created_at' => $asset->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array{plan_code: string, quota_bytes: int|null, video_upload_allowed: bool}
     */
    private function resolveTenantPlanAndQuota(Tenant $tenant, HostingQuotaResolver $quotaResolver): array
    {
        $planCode = Subscription::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', 'active')
            ->orderByDesc('starts_at')
            ->value('plan_code');

        $normalized = is_string($planCode) && trim($planCode) !== ''
            ? strtolower(trim($planCode))
            : 'free';

        $quotas = $quotaResolver->resolveForPlan($normalized);

        return [
            'plan_code' => $normalized,
            'quota_bytes' => $quotas['disk_quota_bytes'],
            'video_upload_allowed' => in_array($normalized, ['grow', 'pro', 'elite'], true),
        ];
    }

    /**
     * @return list<string>
     */
    private function tenantMemberUserIds(Tenant $tenant, string $fallbackUserId): array
    {
        $ids = TenantMembership::query()
            ->where('tenant_id', $tenant->id)
            ->pluck('user_id')
            ->map(static fn ($id): string => (string) $id)
            ->filter(static fn (string $id): bool => $id !== '')
            ->values()
            ->all();

        if (! in_array($fallbackUserId, $ids, true) && $fallbackUserId !== '') {
            $ids[] = $fallbackUserId;
        }

        return $ids;
    }

    private function currentTenantStorageBytes(Tenant $tenant, string $fallbackUserId): int
    {
        $uploadBytes = (int) CustomerMediaUpload::query()
            ->where('tenant_id', (string) $tenant->id)
            ->sum('size_bytes');

        $aiBytes = 0;
        if (Schema::hasTable('generated_images')) {
            $memberIds = $this->tenantMemberUserIds($tenant, $fallbackUserId);
            if ($memberIds !== []) {
                $aiBytes = (int) GeneratedImage::query()
                    ->whereIn('user_id', $memberIds)
                    ->sum('size_bytes');
            }
        }

        return $uploadBytes + $aiBytes;
    }

    /**
     * @return array{provider: string, public_url: string, embed_url: string}|null
     */
    private function parseAndValidateVideoLink(string $rawInput): ?array
    {
        $input = trim($rawInput);
        if ($input === '') {
            return null;
        }

        // Allow pasting an <iframe> snippet safely by extracting only its src attribute.
        if (str_contains(strtolower($input), '<iframe')) {
            if (preg_match('/src\s*=\s*["\']([^"\']+)["\']/i', $input, $m) === 1) {
                $input = html_entity_decode(trim($m[1]), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            } else {
                return null;
            }
        }

        $parts = parse_url($input);
        if (! is_array($parts)) {
            return null;
        }

        $scheme = strtolower((string) ($parts['scheme'] ?? ''));
        $host = strtolower((string) ($parts['host'] ?? ''));
        if ($scheme !== 'https' || $host === '' || ! in_array($host, self::ALLOWED_VIDEO_HOSTS, true)) {
            return null;
        }

        $path = (string) ($parts['path'] ?? '');
        $query = [];
        if (isset($parts['query'])) {
            parse_str((string) $parts['query'], $query);
        }

        // YouTube
        if (str_contains($host, 'youtube') || $host === 'youtu.be') {
            $videoId = '';
            if ($host === 'youtu.be') {
                $videoId = trim($path, '/');
            } elseif (isset($query['v']) && is_string($query['v'])) {
                $videoId = $query['v'];
            } elseif (preg_match('#^/(?:embed|shorts|live)/([A-Za-z0-9_-]{6,20})#', $path, $m) === 1) {
                $videoId = $m[1];
            }
            if (! preg_match('/^[A-Za-z0-9_-]{6,20}$/', $videoId)) {
                return null;
            }

            return [
                'provider' => 'youtube',
                'public_url' => "https://www.youtube.com/watch?v={$videoId}",
                'embed_url' => "https://www.youtube-nocookie.com/embed/{$videoId}",
            ];
        }

        // TikTok
        if (str_contains($host, 'tiktok.com')) {
            if (preg_match('#/(?:video|embed(?:/v2)?)/(\d{8,25})#', $path, $m) === 1) {
                $videoId = $m[1];

                return [
                    'provider' => 'tiktok',
                    'public_url' => $input,
                    'embed_url' => "https://www.tiktok.com/embed/v2/{$videoId}",
                ];
            }

            return null;
        }

        // Facebook Video / Reel
        if (str_contains($host, 'facebook.com') || $host === 'fb.watch') {
            if ($host === 'www.facebook.com' && str_starts_with($path, '/plugins/video.php') && isset($query['href']) && is_string($query['href'])) {
                $inner = $query['href'];
                $encoded = rawurlencode($inner);

                return [
                    'provider' => 'facebook',
                    'public_url' => $inner,
                    'embed_url' => "https://www.facebook.com/plugins/video.php?href={$encoded}&show_text=0",
                ];
            }
            $encoded = rawurlencode($input);

            return [
                'provider' => 'facebook',
                'public_url' => $input,
                'embed_url' => "https://www.facebook.com/plugins/video.php?href={$encoded}&show_text=0",
            ];
        }

        // Vimeo
        if (str_contains($host, 'vimeo.com')) {
            if (preg_match('#/(?:video/)?(\d{5,15})#', $path, $m) === 1) {
                $videoId = $m[1];

                return [
                    'provider' => 'vimeo',
                    'public_url' => "https://vimeo.com/{$videoId}",
                    'embed_url' => "https://player.vimeo.com/video/{$videoId}",
                ];
            }

            return null;
        }

        // Cloudflare R2 direct video (assets.gosme.my)
        if ($host === 'assets.gosme.my') {
            if (! preg_match('/\.(mp4|webm)$/i', $path)) {
                return null;
            }

            return [
                'provider' => 'r2',
                'public_url' => $input,
                'embed_url' => $input,
            ];
        }

        return null;
    }

    private function normalizeMediaType(string $raw): string
    {
        $val = strtolower(trim($raw));

        return in_array($val, ['image', 'video', 'video_link'], true) ? $val : 'image';
    }

    private function normalizeSource(string $raw): string
    {
        $val = strtolower(trim($raw));

        return in_array($val, ['upload', 'ai_generated', 'external_link'], true) ? $val : 'upload';
    }

    private function normalizeFolder(string $raw): string
    {
        $cleaned = trim((string) preg_replace('/\s+/', ' ', mb_substr($raw, 0, 80)));

        return $cleaned !== '' ? $cleaned : 'Umum';
    }
}
