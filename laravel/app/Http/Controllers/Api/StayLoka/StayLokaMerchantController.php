<?php

namespace App\Http\Controllers\Api\StayLoka;

use App\Http\Controllers\Controller;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Models\StayLoka\StayLokaBooking;
use App\Models\StayLoka\StayLokaProperty;
use App\Models\StayLoka\StayLokaSeasonalRate;
use App\Models\StayLoka\StayLokaUnit;
use App\Models\StayLoka\StayLokaUnitNight;
use App\Services\Commerce\CommerceEntitlementService;
use App\Services\Commerce\SuiteSlotService;
use App\Services\HostingUsage\TenantDiskUsageService;
use App\Services\PersonalTenantResolver;
use App\Services\ProjectAuthorizer;
use App\Services\SitePublicationActivator;
use App\Services\SitePublishDeliveryCoordinator;
use App\Services\StayLoka\StayLokaBookingService;
use App\Services\StayLoka\StayLokaNotificationService;
use App\Services\StayLoka\StayLokaPricingService;
use App\Services\StayLoka\StayLokaStorefrontRenderer;
use App\Support\SitePublishSlug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Throwable;

class StayLokaMerchantController extends Controller
{
    public function showProperty(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json($this->serializeProperty($property));
    }

    public function updateProperty(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        $validated = $request->validate([
            'property_name' => ['sometimes', 'string', 'min:2', 'max:180'],
            'logo_url' => ['nullable', 'url', 'max:2000'],
            'primary_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'hero_title' => ['nullable', 'string', 'max:180'],
            'hero_subtitle' => ['nullable', 'string', 'max:320'],
            'hero_image_url' => ['nullable', 'url', 'max:2000'],
            'address' => ['nullable', 'string', 'max:1000'],
            'google_maps_url' => ['nullable', 'url', 'max:2000'],
            'operating_hours' => ['nullable', 'string', 'max:180'],
            'whatsapp_number' => ['nullable', 'string', 'max:32'],
            'whatsapp_booking_enabled' => ['sometimes', 'boolean'],
            'whatsapp_webhook_url' => ['nullable', 'url', 'max:2000'],
            'whatsapp_webhook_secret' => ['sometimes', 'nullable', 'string', 'max:255'],
            'online_payment_enabled' => ['sometimes', 'boolean'],
            'payment_provider' => ['nullable', Rule::in(['toyyibpay', 'billplz'])],
            'payment_sandbox' => ['sometimes', 'boolean'],
            'payment_credentials' => ['sometimes', 'nullable', 'array'],
            'payment_credentials.user_secret_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.category_code' => ['nullable', 'string', 'max:120'],
            'payment_credentials.api_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.collection_id' => ['nullable', 'string', 'max:120'],
            'payment_credentials.x_signature_key' => ['nullable', 'string', 'max:255'],
            'deposit_percent' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'weekend_days_json' => ['sometimes', 'array'],
            'weekend_days_json.*' => ['integer', 'min:0', 'max:6'],
            'check_in_time' => ['sometimes', 'string', 'max:10'],
            'check_out_time' => ['sometimes', 'string', 'max:10'],
            'cancellation_policy' => ['nullable', 'string', 'max:2000'],
            'hold_minutes' => ['sometimes', 'integer', 'min:5', 'max:60'],
            'min_lead_days' => ['sometimes', 'integer', 'min:0', 'max:30'],
            'max_advance_days' => ['sometimes', 'integer', 'min:7', 'max:365'],
            'status' => ['sometimes', Rule::in(['active', 'paused'])],
        ]);

        if (array_key_exists('whatsapp_webhook_secret', $validated)) {
            $secret = trim((string) ($validated['whatsapp_webhook_secret'] ?? ''));
            if ($secret !== '') {
                $property->whatsapp_webhook_secret_encrypted = $secret;
            }
            unset($validated['whatsapp_webhook_secret']);
        }

        if (array_key_exists('payment_credentials', $validated)) {
            $incoming = is_array($validated['payment_credentials']) ? $validated['payment_credentials'] : [];
            $existing = is_array($property->payment_credentials_encrypted) ? $property->payment_credentials_encrypted : [];
            foreach ($incoming as $k => $v) {
                $trimmed = is_string($v) ? trim($v) : '';
                if ($trimmed !== '') {
                    $existing[$k] = $trimmed;
                }
            }
            $property->payment_credentials_encrypted = $existing === [] ? null : $existing;
            unset($validated['payment_credentials']);
        }

        $property->fill($validated);
        $property->save();

        return response()->json($this->serializeProperty($property->fresh()));
    }

    public function publishProperty(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        SuiteSlotService $suiteSlots,
        StayLokaStorefrontRenderer $renderer,
        SitePublishDeliveryCoordinator $deliveryCoordinator,
        SitePublicationActivator $publicationActivator,
        TenantDiskUsageService $diskUsageService,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $tenant = $tenantResolver->requireForUser($request->user());
        $suiteSlots->assertCanActivateSuiteProject($tenant->id, $projectId);

        $existingPub = SitePublication::query()->where('project_id', $projectId)->first();
        $slugInput = trim((string) ($request->input('slug') ?? ($existingPub?->slug ?? '')));
        if ($slugInput === '') {
            return response()->json([
                'message' => 'Sila masukkan subdomain penginapan (contoh: chalettasik) untuk diterbitkan.',
            ], 422);
        }

        $normalized = SitePublishSlug::normalize($slugInput);
        if ($normalized === null) {
            return response()->json([
                'message' => 'Subdomain tidak sah atau telah dikhaskan.',
            ], 422);
        }
        $slug = SitePublishSlug::withPublicationPrefix($normalized);

        $apiBase = rtrim((string) config('app.url'), '/');
        $html = $renderer->renderHtml($property, $slug, $apiBase);
        $sha = hash('sha256', $html);
        $bytes = strlen($html);

        $manifest = [
            'schema_version' => '1.0',
            'template' => 'stayloka-v'.StayLokaStorefrontRenderer::TEMPLATE_VERSION,
            'output_sha256' => $sha,
            'files' => [
                [
                    'path' => 'pages/index.html',
                    'sha256' => $sha,
                    'bytes' => $bytes,
                ],
            ],
        ];
        $manifestJson = (string) json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

        $releaseId = (string) Str::uuid();
        $prefix = trim((string) config('sitespec-renderer.release_prefix', 'releases'), '/').'/'.$releaseId;
        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $destination = $disk->path($prefix);

        File::ensureDirectoryExists($destination.'/pages');
        File::put($destination.'/pages/index.html', $html);
        File::put($destination.'/manifest.json', $manifestJson);

        $totalBytes = $bytes + strlen($manifestJson);
        $attrs = [
            'id' => $releaseId,
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'generation_id' => $property->id,
            'output_sha256' => $sha,
            'manifest' => $manifest,
            'storage_prefix' => $prefix,
            'created_by_user_id' => $request->user()->id,
        ];
        if (Schema::hasColumn('site_releases', 'total_bytes')) {
            $attrs['total_bytes'] = $totalBytes;
        }
        $release = SiteRelease::query()->create($attrs);

        try {
            $diskUsageService->applyDiskDelta($tenant->id, $totalBytes);
        } catch (Throwable $e) {
            Log::warning('stayloka.publish_disk_delta_failed', ['error' => $e->getMessage()]);
        }

        $deliveryCoordinator->afterReleaseCreated($release);
        $publication = $publicationActivator->activate($request->user(), $projectId, $slug, $release);

        return response()->json([
            'published' => true,
            'template' => 'stayloka-v'.StayLokaStorefrontRenderer::TEMPLATE_VERSION,
            'release_id' => $release->id,
            'slug' => $publication->slug,
            'site_url' => $publication->publicBaseUrl().'/',
        ], 201);
    }

    public function indexUnits(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $property->units()->with('seasonalRates')->orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function storeUnit(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $this->validateUnit($request);
        $baseSlug = Str::slug($validated['name']) ?: 'unit';
        $slug = $baseSlug;
        $i = 1;
        while ($property->units()->where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.(++$i);
        }
        $validated['slug'] = $slug;
        $validated['property_id'] = $property->id;

        $unit = StayLokaUnit::query()->create($validated);

        return response()->json($unit->load('seasonalRates'), 201);
    }

    public function updateUnit(
        Request $request,
        string $projectId,
        string $unitId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $unit = $property->units()->whereKey($unitId)->firstOrFail();
        $unit->fill($this->validateUnit($request, true))->save();

        return response()->json($unit->fresh()->load('seasonalRates'));
    }

    public function destroyUnit(
        Request $request,
        string $projectId,
        string $unitId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $unit = $property->units()->whereKey($unitId)->firstOrFail();
        if ($unit->bookings()->exists()) {
            return response()->json([
                'message' => 'Unit ini mempunyai rekod tempahan. Sila nyahaktifkan status unit sebaliknya.',
            ], 409);
        }
        $unit->delete();

        return response()->json(['deleted' => true]);
    }

    public function storeSeasonalRate(
        Request $request,
        string $projectId,
        string $unitId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $unit = $property->units()->whereKey($unitId)->firstOrFail();

        $validated = $request->validate([
            'label' => ['required', 'string', 'max:120'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'nightly_rate_sen' => ['required', 'integer', 'min:100', 'max:100000000'],
        ]);
        $validated['unit_id'] = $unit->id;

        return response()->json(StayLokaSeasonalRate::query()->create($validated), 201);
    }

    public function destroySeasonalRate(
        Request $request,
        string $projectId,
        string $rateId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $rate = StayLokaSeasonalRate::query()
            ->whereHas('unit', static fn ($q) => $q->where('property_id', $property->id))
            ->whereKey($rateId)
            ->firstOrFail();
        $rate->delete();

        return response()->json(['deleted' => true]);
    }

    public function blockDates(
        Request $request,
        string $projectId,
        string $unitId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $unit = $property->units()->whereKey($unitId)->firstOrFail();

        $validated = $request->validate([
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'reason' => ['nullable', 'string', 'max:180'],
        ]);

        $cursor = \Carbon\CarbonImmutable::createFromFormat('!Y-m-d', $validated['start_date'], StayLokaPricingService::TIMEZONE);
        $end = \Carbon\CarbonImmutable::createFromFormat('!Y-m-d', $validated['end_date'], StayLokaPricingService::TIMEZONE);
        $created = 0;

        while ($cursor->lessThanOrEqualTo($end) && $created < 120) {
            $d = $cursor->toDateString();
            $exists = StayLokaUnitNight::query()
                ->where('unit_id', $unit->id)
                ->where('night_date', $d)
                ->exists();
            if (! $exists) {
                StayLokaUnitNight::query()->create([
                    'property_id' => $property->id,
                    'unit_id' => $unit->id,
                    'night_date' => $d,
                    'booking_id' => null,
                    'night_type' => 'owner_block',
                    'rate_sen' => 0,
                    'block_reason' => trim((string) ($validated['reason'] ?? 'Disekat Pemilik')),
                    'created_at' => now(),
                ]);
                $created++;
            }
            $cursor = $cursor->addDay();
        }

        return response()->json(['blocked_nights' => $created], 201);
    }

    public function unblockDate(
        Request $request,
        string $projectId,
        string $unitId,
        string $date,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $unit = $property->units()->whereKey($unitId)->firstOrFail();

        $deleted = StayLokaUnitNight::query()
            ->where('unit_id', $unit->id)
            ->where('night_date', $date)
            ->where('night_type', 'owner_block')
            ->delete();

        return response()->json(['unblocked' => $deleted > 0]);
    }

    public function indexBookings(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        StayLokaBookingService $bookings,
        StayLokaNotificationService $notifications,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $bookings->expireStaleHolds();

        $rows = $property->bookings()
            ->with('unit:id,name,google_maps_url')
            ->orderByDesc('created_at')
            ->limit(200)
            ->get()
            ->map(static function (StayLokaBooking $b) use ($property, $notifications): array {
                $msg = $b->unit ? $notifications->buildConfirmationMessage($property, $b->unit, $b) : '';
                return array_merge($b->toArray(), [
                    'whatsapp_guest_url' => $notifications->buildWhatsAppLink($b->guest_phone, $msg),
                ]);
            });

        return response()->json(['data' => $rows]);
    }

    public function updateBooking(
        Request $request,
        string $projectId,
        string $bookingId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        StayLokaBookingService $bookings,
    ): JsonResponse {
        $property = $this->resolveAuthorizedProperty($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $booking = $property->bookings()->whereKey($bookingId)->firstOrFail();

        $validated = $request->validate([
            'action' => ['sometimes', Rule::in(['confirm', 'check_in', 'complete', 'cancel', 'mark_balance_paid', 'mark_refunded'])],
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $action = $validated['action'] ?? null;
        if ($action === 'cancel') {
            $booking = $bookings->cancelBooking($booking, $validated['reason'] ?? null);
        } elseif ($action === 'confirm') {
            $booking->forceFill(['status' => 'confirmed'])->save();
        } elseif ($action === 'check_in') {
            $booking->forceFill(['status' => 'checked_in'])->save();
        } elseif ($action === 'complete') {
            $booking->forceFill(['status' => 'completed'])->save();
        } elseif ($action === 'mark_balance_paid') {
            $booking->forceFill(['balance_paid_at' => now()])->save();
        } elseif ($action === 'mark_refunded') {
            $booking->forceFill(['payment_status' => 'refunded', 'status' => 'cancelled'])->save();
            StayLokaUnitNight::query()->where('booking_id', $booking->id)->delete();
        }

        return response()->json($booking->fresh()->load('unit:id,name,google_maps_url'));
    }

    /**
     * @return array<string, mixed>
     */
    private function validateUnit(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'name' => [$req, 'string', 'min:2', 'max:180'],
            'unit_type' => ['sometimes', 'string', 'max:60'],
            'description' => ['nullable', 'string', 'max:2000'],
            'bedrooms' => ['sometimes', 'integer', 'min:0', 'max:20'],
            'max_guests' => [$req, 'integer', 'min:1', 'max:50'],
            'amenities_json' => ['sometimes', 'nullable', 'array'],
            'amenities_json.*' => ['string', 'max:80'],
            'address' => ['nullable', 'string', 'max:1000'],
            'google_maps_url' => ['nullable', 'url', 'max:2000'],
            'image_url' => ['nullable', 'url', 'max:2000'],
            'gallery_urls' => ['sometimes', 'nullable', 'array'],
            'gallery_urls.*' => ['url', 'max:2000'],
            'weekday_rate_sen' => [$req, 'integer', 'min:100', 'max:100000000'],
            'weekend_rate_sen' => [$req, 'integer', 'min:100', 'max:100000000'],
            'cleaning_fee_sen' => ['sometimes', 'integer', 'min:0', 'max:10000000'],
            'min_nights' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:1000'],
        ]);
    }

    private function resolveAuthorizedProperty(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): StayLokaProperty {
        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $entitlements->assertAllowed($tenant->id);
        $project = $authorizer->findOwnedOrFail($user, $projectId);

        return StayLokaProperty::query()->firstOrCreate(
            ['project_id' => $project->id],
            [
                'tenant_id' => $tenant->id,
                'property_name' => $project->name ?: 'StayLoka',
                'primary_color' => '#075B46',
                'hero_title' => 'Percutian Tenang, Kenangan Indah',
                'hero_subtitle' => 'Homestay & chalet selesa di tengah alam semula jadi Malaysia.',
                'operating_hours' => '8.00 pagi – 10.00 malam',
                'deposit_percent' => 30,
                'weekend_days_json' => [5, 6],
                'check_in_time' => '15:00',
                'check_out_time' => '12:00',
                'hold_minutes' => 15,
                'min_lead_days' => 0,
                'max_advance_days' => 180,
                'cancellation_policy' => 'Pembatalan sekurang-kurangnya 7 hari sebelum check-in layak pindah tarikh. Pembatalan kurang daripada 7 hari tidak layak pemulangan deposit.',
                'template_version' => StayLokaStorefrontRenderer::TEMPLATE_VERSION,
                'status' => 'active',
            ],
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeProperty(StayLokaProperty $property): array
    {
        $pub = SitePublication::query()->where('project_id', $property->project_id)->first();

        return array_merge($property->toArray(), [
            'weekend_days_json' => $property->weekendDays(),
            'credentials_status' => $property->maskedCredentialsStatus(),
            'has_payment_credentials' => $property->hasPaymentCredentials(),
            'published_slug' => $pub?->slug,
            'published_url' => $pub ? $pub->publicBaseUrl().'/' : null,
        ]);
    }
}
