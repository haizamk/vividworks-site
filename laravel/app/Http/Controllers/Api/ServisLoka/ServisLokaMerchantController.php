<?php

namespace App\Http\Controllers\Api\ServisLoka;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ServisLoka\ServisLokaBlockedDate;
use App\Models\ServisLoka\ServisLokaBooking;
use App\Models\ServisLoka\ServisLokaBusiness;
use App\Models\ServisLoka\ServisLokaPackage;
use App\Models\ServisLoka\ServisLokaTimeSlot;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Services\Commerce\CommerceEntitlementService;
use App\Services\Commerce\SuiteSlotService;
use App\Services\Hosting\TenantDiskUsageService;
use App\Services\ServisLoka\ServisLokaBookingService;
use App\Services\ServisLoka\ServisLokaStorefrontRenderer;
use App\Services\ServisLoka\ServisLokaWhatsAppService;
use App\Support\Identity\PersonalTenantResolver;
use App\Support\Identity\ProjectAuthorizer;
use App\Support\SitePublish\Cloudflare\SitePublishDeliveryCoordinator;
use App\Support\SitePublish\SitePublicationActivator;
use App\Support\SitePublish\SitePublishSlug;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use RuntimeException;
use Throwable;

class ServisLokaMerchantController extends Controller
{
    public function showBusiness(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json($this->serializeBusiness($business));
    }

    public function updateBusiness(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        $validated = $request->validate([
            'business_name' => ['sometimes', 'string', 'min:2', 'max:180'],
            'tagline' => ['nullable', 'string', 'max:220'],
            'logo_url' => ['nullable', 'url', 'max:2000'],
            'primary_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'hero_title' => ['nullable', 'string', 'max:180'],
            'hero_subtitle' => ['nullable', 'string', 'max:320'],
            'hero_image_url' => ['nullable', 'url', 'max:2000'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:180'],
            'whatsapp_number' => ['nullable', 'string', 'max:40'],
            'whatsapp_enabled' => ['sometimes', 'boolean'],
            'fonnte_token' => ['sometimes', 'nullable', 'string', 'max:255'],
            'fonnte_device_label' => ['nullable', 'string', 'max:120'],
            'notify_email' => ['nullable', 'email', 'max:180'],
            'operating_days' => ['sometimes', 'string', 'max:120'],
            'operating_hours' => ['sometimes', 'string', 'max:120'],
            'service_areas' => ['nullable', 'string', 'max:500'],
            'address' => ['nullable', 'string', 'max:1000'],
            'online_payment_enabled' => ['sometimes', 'boolean'],
            'payment_provider' => ['nullable', Rule::in(['toyyibpay', 'billplz'])],
            'payment_sandbox' => ['sometimes', 'boolean'],
            'payment_credentials' => ['sometimes', 'nullable', 'array'],
            'payment_credentials.user_secret_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.category_code' => ['nullable', 'string', 'max:120'],
            'payment_credentials.api_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.collection_id' => ['nullable', 'string', 'max:120'],
            'payment_credentials.x_signature_key' => ['nullable', 'string', 'max:255'],
            'default_travel_fee_sen' => ['sometimes', 'integer', 'min:0', 'max:500000'],
            'status' => ['sometimes', Rule::in(['active', 'paused'])],
        ]);

        if (array_key_exists('fonnte_token', $validated)) {
            $token = trim((string) ($validated['fonnte_token'] ?? ''));
            if ($token === '__CLEAR__') {
                $business->fonnte_token_encrypted = null;
            } elseif ($token !== '') {
                $business->fonnte_token_encrypted = $token;
            }
            unset($validated['fonnte_token']);
        }

        if (array_key_exists('payment_credentials', $validated)) {
            $incoming = is_array($validated['payment_credentials']) ? $validated['payment_credentials'] : [];
            $existing = is_array($business->payment_credentials_encrypted) ? $business->payment_credentials_encrypted : [];
            foreach ($incoming as $k => $v) {
                $trimmed = is_string($v) ? trim($v) : '';
                if ($trimmed !== '') {
                    $existing[$k] = $trimmed;
                }
            }
            $business->payment_credentials_encrypted = $existing === [] ? null : $existing;
            unset($validated['payment_credentials']);
        }

        $business->fill($validated);
        $business->save();

        return response()->json($this->serializeBusiness($business->fresh()));
    }

    public function publishBusiness(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        SuiteSlotService $suiteSlots,
        ServisLokaStorefrontRenderer $renderer,
        SitePublishDeliveryCoordinator $deliveryCoordinator,
        SitePublicationActivator $publicationActivator,
        TenantDiskUsageService $diskUsageService,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $tenant = $tenantResolver->requireForUser($request->user());
        $suiteSlots->assertCanActivateSuiteProject($tenant->id, $projectId);

        $existingPub = SitePublication::query()->where('project_id', $projectId)->first();
        $slugInput = trim((string) ($request->input('slug') ?? ($existingPub?->slug ?? '')));
        if ($slugInput === '') {
            return response()->json([
                'message' => 'Sila masukkan subdomain perniagaan (contoh: sejukaircond) untuk diterbitkan.',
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
        $html = $renderer->renderHtml($business, $slug, $apiBase);
        $sha = hash('sha256', $html);
        $bytes = strlen($html);

        $manifest = [
            'schema_version' => '1.0',
            'template' => ServisLokaStorefrontRenderer::TEMPLATE_ID.'-v'.ServisLokaStorefrontRenderer::TEMPLATE_VERSION,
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
            'generation_id' => $business->id,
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
            Log::warning('servisloka.publish_disk_delta_failed', ['error' => $e->getMessage()]);
        }

        $deliveryCoordinator->afterReleaseCreated($release);
        $publication = $publicationActivator->activate($request->user(), $projectId, $slug, $release);

        return response()->json([
            'published' => true,
            'template' => ServisLokaStorefrontRenderer::TEMPLATE_ID.'-v'.ServisLokaStorefrontRenderer::TEMPLATE_VERSION,
            'release_id' => $release->id,
            'slug' => $publication->slug,
            'site_url' => $publication->publicBaseUrl().'/',
        ], 201);
    }

    public function indexPackages(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $business->packages()->orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function storePackage(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $this->validatePackage($request);

        $baseSlug = Str::slug($validated['name']) ?: 'pakej';
        $slug = $baseSlug;
        $i = 1;
        while ($business->packages()->where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.(++$i);
        }
        $validated['slug'] = $slug;
        $validated['business_id'] = $business->id;

        return response()->json(ServisLokaPackage::query()->create($validated), 201);
    }

    public function updatePackage(
        Request $request,
        string $projectId,
        string $packageId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $pkg = $business->packages()->whereKey($packageId)->firstOrFail();
        $pkg->fill($this->validatePackage($request, true))->save();

        return response()->json($pkg->fresh());
    }

    public function destroyPackage(
        Request $request,
        string $projectId,
        string $packageId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $pkg = $business->packages()->whereKey($packageId)->firstOrFail();
        if ($pkg->bookings()->exists()) {
            return response()->json([
                'message' => 'Pakej ini mempunyai rekod tempahan. Sila nyahaktifkan status pakej sebaliknya.',
            ], 409);
        }
        $pkg->delete();

        return response()->json(['deleted' => true]);
    }

    public function indexSlots(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'slots' => $business->timeSlots()->orderBy('sort_order')->orderBy('start_time')->get(),
            'blocked_dates' => $business->blockedDates()->orderBy('blocked_date')->limit(90)->get(),
        ]);
    }

    public function storeSlot(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:60'],
            'start_time' => ['required', 'string', 'max:8'],
            'end_time' => ['required', 'string', 'max:8'],
            'capacity' => ['required', 'integer', 'min:1', 'max:50'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100'],
        ]);
        $validated['business_id'] = $business->id;

        return response()->json(ServisLokaTimeSlot::query()->create($validated), 201);
    }

    public function updateSlot(
        Request $request,
        string $projectId,
        string $slotId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $slot = $business->timeSlots()->whereKey($slotId)->firstOrFail();
        $validated = $request->validate([
            'label' => ['sometimes', 'string', 'max:60'],
            'start_time' => ['sometimes', 'string', 'max:8'],
            'end_time' => ['sometimes', 'string', 'max:8'],
            'capacity' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100'],
        ]);
        $slot->fill($validated)->save();

        return response()->json($slot->fresh());
    }

    public function blockDate(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'blocked_date' => ['required', 'date_format:Y-m-d'],
            'reason' => ['nullable', 'string', 'max:180'],
        ]);

        $blocked = ServisLokaBlockedDate::query()->firstOrCreate(
            ['business_id' => $business->id, 'blocked_date' => $validated['blocked_date']],
            ['reason' => trim((string) ($validated['reason'] ?? 'Cuti Operasi')), 'created_at' => now()],
        );

        return response()->json($blocked, 201);
    }

    public function unblockDate(
        Request $request,
        string $projectId,
        string $date,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $deleted = $business->blockedDates()->where('blocked_date', $date)->delete();

        return response()->json(['unblocked' => $deleted > 0]);
    }

    public function indexBookings(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $slugForTracking = $pub?->slug ?: $projectId;

        $rows = $business->bookings()
            ->with(['package:id,name,category,price_type,base_price_sen', 'timeSlot:id,label,capacity', 'statusLogs', 'quote.items'])
            ->orderByDesc('created_at')
            ->limit(200)
            ->get()
            ->map(static function (ServisLokaBooking $b) use ($business, $wa, $spaBase, $slugForTracking): array {
                $trackingUrl = $spaBase.'/servisloka/'.$slugForTracking.'/jejak/'.$b->tracking_token;
                $msg = $wa->buildMessage($business, $b, 'confirmed', $trackingUrl, $b->quote?->total_sen);

                return array_merge($b->toArray(), [
                    'status_label' => ServisLokaWhatsAppService::STATUS_LABELS[$b->status] ?? $b->status,
                    'tracking_url' => $trackingUrl,
                    'whatsapp_guest_url' => $wa->buildWhatsAppLink($b->customer_phone, $msg),
                ]);
            });

        return response()->json(['data' => $rows]);
    }

    public function updateBookingStatus(
        Request $request,
        string $projectId,
        string $bookingId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $booking = $business->bookings()->whereKey($bookingId)->firstOrFail();

        $validated = $request->validate([
            'status' => ['required', Rule::in(ServisLokaBookingService::ACTIVE_STATUSES)],
            'public_note' => ['nullable', 'string', 'max:500'],
            'assigned_technician' => ['nullable', 'string', 'max:120'],
            'preferred_date' => ['nullable', 'date_format:Y-m-d'],
            'time_slot_id' => ['nullable', 'uuid'],
            'notify_whatsapp' => ['sometimes', 'boolean'],
        ]);

        try {
            $updated = $service->updateStatus(
                $booking,
                $validated['status'],
                $validated['public_note'] ?? null,
                $request->user()->name ?: 'Pemilik',
                $validated['assigned_technician'] ?? null,
                $validated['preferred_date'] ?? null,
                $validated['time_slot_id'] ?? null,
            );
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 409 ? 409 : 422);
        }

        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $slugForTracking = $pub?->slug ?: $projectId;
        $trackingUrl = $spaBase.'/servisloka/'.$slugForTracking.'/jejak/'.$updated->tracking_token;

        $notif = null;
        if (($validated['notify_whatsapp'] ?? true) === true) {
            $event = match ($updated->status) {
                'confirmed' => 'confirmed',
                'technician_en_route' => 'technician_en_route',
                'completed' => 'completed',
                default => 'status_update',
            };
            $notif = $wa->dispatchBookingNotification($business, $updated, $event, $trackingUrl);
        }

        return response()->json([
            'booking' => array_merge($updated->toArray(), [
                'status_label' => ServisLokaWhatsAppService::STATUS_LABELS[$updated->status] ?? $updated->status,
                'tracking_url' => $trackingUrl,
            ]),
            'notification' => $notif,
        ]);
    }

    public function upsertQuote(
        Request $request,
        string $projectId,
        string $bookingId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        ServisLokaBookingService $service,
        ServisLokaWhatsAppService $wa,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $booking = $business->bookings()->whereKey($bookingId)->firstOrFail();

        $validated = $request->validate([
            'owner_note' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1', 'max:30'],
            'items.*.item_type' => ['required', Rule::in(['package', 'inspection', 'travel', 'part', 'addon'])],
            'items.*.label' => ['required', 'string', 'max:180'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'items.*.unit_price_sen' => ['required', 'integer', 'min:0', 'max:100000000'],
        ]);

        $quote = $service->upsertQuote(
            $booking,
            $validated['items'],
            $validated['owner_note'] ?? null,
            $request->user()->name ?: 'Pemilik',
        );

        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $slugForTracking = $pub?->slug ?: $projectId;
        $trackingUrl = $spaBase.'/servisloka/'.$slugForTracking.'/jejak/'.$booking->tracking_token;
        $notif = $wa->dispatchBookingNotification($business, $booking->fresh('package'), 'quote_sent', $trackingUrl, (int) $quote->total_sen);

        return response()->json([
            'quote' => $quote,
            'notification' => $notif,
        ]);
    }

    public function indexWhatsAppLogs(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $business = $this->resolveAuthorizedBusiness($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $business->whatsappLogs()->orderByDesc('created_at')->limit(100)->get(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatePackage(Request $request, bool $partial = false): array
    {
        $req = $partial ? 'sometimes' : 'required';

        return $request->validate([
            'category' => [$req, Rule::in(['service', 'repair'])],
            'name' => [$req, 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:2000'],
            'image_url' => ['nullable', 'url', 'max:2000'],
            'price_type' => [$req, Rule::in(['fixed', 'starting_from', 'inspection'])],
            'base_price_sen' => [$req, 'integer', 'min:0', 'max:100000000'],
            'price_unit_label' => ['sometimes', 'string', 'max:40'],
            'duration_minutes' => ['sometimes', 'integer', 'min:15', 'max:600'],
            'supported_ac_types_json' => ['sometimes', 'nullable', 'array'],
            'supported_ac_types_json.*' => ['string', 'max:80'],
            'included_items_json' => ['sometimes', 'nullable', 'array'],
            'included_items_json.*' => ['string', 'max:160'],
            'confirmation_mode' => [$req, Rule::in(['auto_confirm', 'owner_approval'])],
            'payment_mode' => [$req, Rule::in(['pay_on_site', 'fpx_prepay'])],
            'is_popular' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:1000'],
        ]);
    }

    private function resolveAuthorizedBusiness(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): ServisLokaBusiness {
        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $entitlements->assertAllowed($tenant->id);
        $authorizer->assertUserOwnsProjectId($user, $projectId);

        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $business = ServisLokaBusiness::query()->firstOrCreate(
            ['project_id' => $project->project_id],
            [
                'tenant_id' => $tenant->id,
                'business_name' => $project->display_name ?: 'ServisLoka Aircond',
                'tagline' => 'Pakar Servis & Pembaikan Aircond',
                'primary_color' => '#0E746D',
                'hero_title' => 'Servis Aircond Tanpa Pening Kepala',
                'hero_subtitle' => 'Tempah servis dan pembaikan aircond dengan mudah. Kami uruskan selebihnya.',
                'operating_days' => 'Isnin – Sabtu',
                'operating_hours' => '9.00 pagi – 6.00 petang',
                'service_areas' => 'Kajang, Bangi, Putrajaya, Semenyih dan kawasan sekitar',
                'template_version' => ServisLokaStorefrontRenderer::TEMPLATE_VERSION,
                'status' => 'active',
            ],
        );

        // Auto-seed 3 canonical packages + 4 slots on first access so merchants can launch immediately.
        if (! $business->packages()->exists()) {
            $this->seedDefaultPackagesAndSlots($business);
        }

        return $business;
    }

    private function seedDefaultPackagesAndSlots(ServisLokaBusiness $business): void
    {
        $defaults = [
            [
                'category' => 'service',
                'name' => 'Servis Asas',
                'slug' => 'servis-asas',
                'description' => 'Servis rutin untuk penjagaan prestasi aircond anda.',
                'image_url' => '/images/servisloka/service-basic.jpg',
                'price_type' => 'fixed',
                'base_price_sen' => 8000,
                'price_unit_label' => '/unit',
                'duration_minutes' => 45,
                'included_items_json' => [
                    'Pembersihan penapis udara',
                    'Pemeriksaan fungsi asas & suhu',
                    'Pemeriksaan aliran udara & saliran',
                ],
                'confirmation_mode' => 'auto_confirm',
                'payment_mode' => 'pay_on_site',
                'is_popular' => false,
                'sort_order' => 1,
            ],
            [
                'category' => 'service',
                'name' => 'Chemical Wash',
                'slug' => 'chemical-wash',
                'description' => 'Pembersihan mendalam untuk kerja pendinginan lebih berkesan.',
                'image_url' => '/images/servisloka/service-chemical.jpg',
                'price_type' => 'fixed',
                'base_price_sen' => 15000,
                'price_unit_label' => '/unit',
                'duration_minutes' => 75,
                'included_items_json' => [
                    'Pembersihan coil menggunakan chemical khas',
                    'Pembersihan blower & takungan air',
                    'Pemeriksaan tekanan gas & prestasi sejuk',
                ],
                'confirmation_mode' => 'auto_confirm',
                'payment_mode' => 'pay_on_site',
                'is_popular' => true,
                'sort_order' => 2,
            ],
            [
                'category' => 'repair',
                'name' => 'Pemeriksaan & Pembaikan',
                'slug' => 'pemeriksaan-pembaikan',
                'description' => 'Penyelesaian untuk masalah aircond tidak sejuk, bocor atau rosak.',
                'image_url' => '/images/servisloka/service-repair.jpg',
                'price_type' => 'inspection',
                'base_price_sen' => 5000,
                'price_unit_label' => '(yuran pemeriksaan)',
                'duration_minutes' => 60,
                'included_items_json' => [
                    'Diagnosis masalah di lokasi',
                    'Sebut harga pembaikan telus sebelum kerja',
                    'Pembaikan & ujian fungsi menyeluruh',
                ],
                'confirmation_mode' => 'owner_approval',
                'payment_mode' => 'pay_on_site',
                'is_popular' => false,
                'sort_order' => 3,
            ],
        ];

        foreach ($defaults as $item) {
            ServisLokaPackage::query()->firstOrCreate(
                ['business_id' => $business->id, 'slug' => $item['slug']],
                array_merge($item, ['business_id' => $business->id]),
            );
        }

        if (! $business->timeSlots()->exists()) {
            $slots = [
                ['label' => '9.00 pagi', 'start_time' => '09:00', 'end_time' => '11:00', 'capacity' => 2, 'sort_order' => 1],
                ['label' => '11.00 pagi', 'start_time' => '11:00', 'end_time' => '13:00', 'capacity' => 2, 'sort_order' => 2],
                ['label' => '2.00 ptg', 'start_time' => '14:00', 'end_time' => '16:00', 'capacity' => 2, 'sort_order' => 3],
                ['label' => '4.00 ptg', 'start_time' => '16:00', 'end_time' => '18:00', 'capacity' => 2, 'sort_order' => 4],
            ];
            foreach ($slots as $slot) {
                ServisLokaTimeSlot::query()->create(array_merge($slot, ['business_id' => $business->id]));
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeBusiness(ServisLokaBusiness $business): array
    {
        $pub = SitePublication::query()->where('project_id', $business->project_id)->first();

        return array_merge($business->toArray(), [
            'credentials_status' => $business->maskedCredentialsStatus(),
            'has_fonnte_token' => $business->hasFonnteToken(),
            'has_payment_credentials' => $business->hasPaymentCredentials(),
            'published_slug' => $pub?->slug,
            'published_url' => $pub ? $pub->publicBaseUrl().'/' : null,
        ]);
    }
}
