<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MediaAsset;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\Cloudflare\CloudflarePublishApiClient;
use App\Support\SitePublish\Cloudflare\CloudflarePublishDeliveryConfig;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

class CustomerMediaUploadController extends Controller
{
    private const ALLOWED_MIME_EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public function index(Request $request, PersonalTenantResolver $tenantResolver): JsonResponse
    {
        $tenant = $tenantResolver->requireForUser($request->user());

        $assets = MediaAsset::query()
            ->where('tenant_id', (string) $tenant->id)
            ->where('source', 'user_upload')
            ->whereNotNull('public_url')
            ->orderByDesc('created_at')
            ->limit(40)
            ->get([
                'id',
                'r2_key',
                'public_url',
                'mime_type',
                'size_bytes',
                'prompt',
                'created_at',
            ])
            ->map(static fn (MediaAsset $asset): array => [
                'id' => (string) $asset->id,
                'r2_key' => (string) $asset->r2_key,
                'public_url' => (string) $asset->public_url,
                'mime_type' => (string) $asset->mime_type,
                'size_bytes' => (int) $asset->size_bytes,
                'label' => trim((string) ($asset->prompt ?? '')) !== '' ? (string) $asset->prompt : 'Gambar muat naik',
                'created_at' => $asset->created_at?->toIso8601String(),
            ])
            ->values();

        return response()->json([
            'ok' => true,
            'data' => $assets,
        ]);
    }

    public function store(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $projectAuthorizer,
        CloudflarePublishApiClient $r2Client,
    ): JsonResponse {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:5120'],
            'project_id' => ['sometimes', 'nullable', 'string', 'max:100'],
            'alt_text' => ['sometimes', 'nullable', 'string', 'max:240'],
        ]);

        $file = $request->file('file');
        $realPath = $file?->getRealPath();
        if (! $file || ! $realPath || ! is_readable($realPath)) {
            throw ValidationException::withMessages([
                'file' => ['Fail gambar tidak dapat dibaca.'],
            ]);
        }

        // Verify actual image header bytes (reject SVG/HTML/disguised scripts).
        $imageInfo = @getimagesize($realPath);
        $detectedMime = is_array($imageInfo) ? strtolower((string) ($imageInfo['mime'] ?? '')) : '';
        if (! isset(self::ALLOWED_MIME_EXTENSIONS[$detectedMime])) {
            throw ValidationException::withMessages([
                'file' => ['Hanya gambar JPG, PNG, atau WebP yang sah dibenarkan.'],
            ]);
        }

        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $rawProjectId = isset($validated['project_id']) ? trim((string) $validated['project_id']) : '';
        $scope = 'general';
        if ($rawProjectId !== '') {
            $projectAuthorizer->assertUserOwnsProjectId($user, $rawProjectId);
            $safeScope = preg_replace('/[^a-zA-Z0-9_-]/', '', $rawProjectId);
            if ($safeScope !== '') {
                $scope = $safeScope;
            }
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
                'file' => ['Fail gambar kosong atau rosak.'],
            ]);
        }

        $ext = self::ALLOWED_MIME_EXTENSIONS[$detectedMime];
        $objectKey = "tenants/{$user->getKey()}/uploads/{$scope}/".Str::uuid().".{$ext}";

        try {
            $r2Client->putR2Object($objectKey, $bytes, $detectedMime);
        } catch (Throwable) {
            return response()->json([
                'ok' => false,
                'message' => 'Gagal memuat naik gambar ke storan. Sila cuba sebentar lagi.',
            ], 502);
        }

        $publicBase = rtrim((string) config('ai-routing.r2_public_base_url', 'https://assets.gosme.my'), '/');
        $publicUrl = $publicBase.'/'.$objectKey;
        $altText = isset($validated['alt_text']) ? trim((string) $validated['alt_text']) : '';
        $originalName = pathinfo((string) $file->getClientOriginalName(), PATHINFO_FILENAME);
        $safeLabel = trim((string) preg_replace('/\s+/', ' ', mb_substr($altText !== '' ? $altText : $originalName, 0, 120)));
        if ($safeLabel === '') {
            $safeLabel = 'Gambar muat naik';
        }

        $asset = MediaAsset::query()->create([
            'tenant_id' => (string) $tenant->id,
            'category_slug' => 'user-upload',
            'slot_type' => 'upload',
            'source' => 'user_upload',
            'prompt' => $safeLabel,
            'r2_bucket' => CloudflarePublishDeliveryConfig::bucket(),
            'r2_key' => $objectKey,
            'public_url' => $publicUrl,
            'mime_type' => $detectedMime,
            'size_bytes' => strlen($bytes),
            'is_shared_library' => false,
        ]);

        return response()->json([
            'ok' => true,
            'data' => [
                'id' => (string) $asset->id,
                'r2_key' => (string) $asset->r2_key,
                'public_url' => (string) $asset->public_url,
                'mime_type' => (string) $asset->mime_type,
                'size_bytes' => (int) $asset->size_bytes,
                'label' => $safeLabel,
                'created_at' => $asset->created_at?->toIso8601String(),
            ],
        ], 201);
    }
}
