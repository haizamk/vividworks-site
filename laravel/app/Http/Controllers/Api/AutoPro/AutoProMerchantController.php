<?php

namespace App\Http\Controllers\Api\AutoPro;

use App\Http\Controllers\Controller;
use App\Models\AutoPro\AutoProBlockedDate;
use App\Models\AutoPro\AutoProJob;
use App\Models\AutoPro\AutoProMechanic;
use App\Models\AutoPro\AutoProServiceCategory;
use App\Models\AutoPro\AutoProServicePackage;
use App\Models\AutoPro\AutoProTimeSlot;
use App\Models\AutoPro\AutoProWorkBay;
use App\Models\AutoPro\AutoProWorkshop;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Services\AutoPro\AutoProJobService;
use App\Services\AutoPro\AutoProStorefrontRenderer;
use App\Services\AutoPro\AutoProWhatsAppService;
use App\Services\Commerce\CommerceEntitlementService;
use App\Services\Commerce\SuiteSlotService;
use App\Services\Hosting\TenantDiskUsageService;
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

class AutoProMerchantController extends Controller
{
    public function showWorkshop(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $workshop = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json($this->serializeWorkshop($workshop, $wa));
    }

    public function updateWorkshop(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $workshop = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        $validated = $request->validate([
            'workshop_name' => ['sometimes', 'string', 'min:2', 'max:180'],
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
            'notify_email' => ['nullable', 'email', 'max:180'],
            'wa_templates_json' => ['sometimes', 'nullable', 'array'],
            'operating_days' => ['sometimes', 'string', 'max:120'],
            'operating_hours' => ['sometimes', 'string', 'max:120'],
            'service_areas' => ['nullable', 'string', 'max:500'],
            'address' => ['nullable', 'string', 'max:1000'],
            'max_daily_vehicles' => ['sometimes', 'integer', 'min:1', 'max:200'],
            'status' => ['sometimes', Rule::in(['active', 'paused'])],
        ]);

        if (array_key_exists('fonnte_token', $validated)) {
            $token = trim((string) ($validated['fonnte_token'] ?? ''));
            if ($token === '__CLEAR__') {
                $workshop->fonnte_token_encrypted = null;
            } elseif ($token !== '') {
                $workshop->fonnte_token_encrypted = $token;
            }
            unset($validated['fonnte_token']);
        }

        $workshop->fill($validated)->save();

        return response()->json($this->serializeWorkshop($workshop->fresh(), $wa));
    }

    public function publishWorkshop(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        SuiteSlotService $suiteSlots,
        AutoProStorefrontRenderer $renderer,
        SitePublishDeliveryCoordinator $deliveryCoordinator,
        SitePublicationActivator $publicationActivator,
        TenantDiskUsageService $diskUsageService,
    ): JsonResponse {
        $workshop = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $tenant = $tenantResolver->requireForUser($request->user());
        $suiteSlots->assertCanActivateSuiteProject($tenant->id, $projectId);

        $existingPub = SitePublication::query()->where('project_id', $projectId)->first();
        $slugInput = trim((string) ($request->input('slug') ?? ($existingPub?->slug ?? '')));
        if ($slugInput === '') {
            return response()->json([
                'message' => 'Sila masukkan subdomain bengkel (contoh: bengkelautopro) untuk diterbitkan.',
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
        $html = $renderer->renderHtml($workshop, $slug, $apiBase);
        $sha = hash('sha256', $html);
        $bytes = strlen($html);

        $manifest = [
            'schema_version' => '1.0',
            'template' => AutoProStorefrontRenderer::TEMPLATE_ID.'-v'.AutoProStorefrontRenderer::TEMPLATE_VERSION,
            'output_sha256' => $sha,
            'files' => [
                ['path' => 'pages/index.html', 'sha256' => $sha, 'bytes' => $bytes],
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
            'generation_id' => $workshop->id,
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
            Log::warning('autopro.publish_disk_delta_failed', ['error' => $e->getMessage()]);
        }

        $deliveryCoordinator->afterReleaseCreated($release);
        $publication = $publicationActivator->activate($request->user(), $projectId, $slug, $release);

        return response()->json([
            'published' => true,
            'template' => AutoProStorefrontRenderer::TEMPLATE_ID.'-v'.AutoProStorefrontRenderer::TEMPLATE_VERSION,
            'release_id' => $release->id,
            'slug' => $publication->slug,
            'site_url' => $publication->publicBaseUrl().'/',
        ], 201);
    }

    public function indexCatalog(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'categories' => $ws->categories()->orderBy('sort_order')->get(),
            'packages' => $ws->packages()->with('category:id,name')->orderBy('sort_order')->get(),
            'slots' => $ws->timeSlots()->orderBy('sort_order')->get(),
            'blocked_dates' => $ws->blockedDates()->orderBy('blocked_date')->limit(90)->get(),
        ]);
    }

    public function storePackage(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'category_id' => ['nullable', 'uuid'],
            'name' => ['required', 'string', 'min:2', 'max:180'],
            'description' => ['nullable', 'string', 'max:1000'],
            'price_type' => ['required', Rule::in(['fixed', 'starting_from', 'inspection'])],
            'base_price_sen' => ['required', 'integer', 'min:0', 'max:100000000'],
            'estimated_minutes' => ['sometimes', 'integer', 'min:15', 'max:1440'],
            'confirmation_mode' => ['required', Rule::in(['auto_confirm', 'owner_approval'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $baseSlug = Str::slug($validated['name']) ?: 'servis';
        $slug = $baseSlug;
        $i = 1;
        while ($ws->packages()->where('slug', $slug)->exists()) {
            $slug = $baseSlug.'-'.(++$i);
        }
        $validated['slug'] = $slug;
        $validated['workshop_id'] = $ws->id;

        return response()->json(AutoProServicePackage::query()->create($validated), 201);
    }

    public function destroyPackage(
        Request $request,
        string $projectId,
        string $packageId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $pkg = $ws->packages()->whereKey($packageId)->firstOrFail();
        $pkg->delete();

        return response()->json(['deleted' => true]);
    }

    public function updateSlot(
        Request $request,
        string $projectId,
        string $slotId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $slot = $ws->timeSlots()->whereKey($slotId)->firstOrFail();
        $validated = $request->validate([
            'label' => ['sometimes', 'string', 'max:60'],
            'capacity' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'is_active' => ['sometimes', 'boolean'],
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
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'blocked_date' => ['required', 'date_format:Y-m-d'],
            'reason' => ['nullable', 'string', 'max:180'],
        ]);
        $blocked = AutoProBlockedDate::query()->firstOrCreate(
            ['workshop_id' => $ws->id, 'blocked_date' => $validated['blocked_date']],
            ['reason' => trim((string) ($validated['reason'] ?? 'Cuti Bengkel')), 'created_at' => now()],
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
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json(['unblocked' => $ws->blockedDates()->where('blocked_date', $date)->delete() > 0]);
    }

    public function indexWorkshopResources(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'mechanics' => $ws->mechanics()->orderBy('name')->get(),
            'bays' => $ws->workBays()->orderBy('sort_order')->get(),
        ]);
    }

    public function storeMechanic(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'specialty' => ['nullable', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);
        $validated['workshop_id'] = $ws->id;

        return response()->json(AutoProMechanic::query()->create($validated), 201);
    }

    public function storeBay(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'bay_type' => ['sometimes', 'string', 'max:60'],
        ]);
        $validated['workshop_id'] = $ws->id;

        return response()->json(AutoProWorkBay::query()->create($validated), 201);
    }

    public function indexCustomers(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $ws->customers()
                ->with(['vehicles.jobs' => static fn ($q) => $q->select('id', 'vehicle_id', 'job_number', 'status', 'preferred_date', 'mileage_at_service', 'approved_total_sen', 'estimated_total_sen')->limit(10)])
                ->orderByDesc('updated_at')
                ->limit(200)
                ->get(),
        ]);
    }

    public function indexJobs(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $slug = $pub?->slug ?: $projectId;

        $rows = $ws->jobs()
            ->with(['customer', 'vehicle', 'package:id,name', 'mechanic:id,name', 'bay:id,name', 'quotations.items', 'statusLogs'])
            ->orderByDesc('created_at')
            ->limit(200)
            ->get()
            ->map(static function (AutoProJob $job) use ($ws, $wa, $spaBase, $slug): array {
                $trackingUrl = $spaBase.'/autopro/'.$slug.'/jejak/'.$job->tracking_token;
                $msg = $wa->buildMessage($ws, $job, 'status_update', $trackingUrl);

                return array_merge($job->toArray(), [
                    'status_label' => AutoProWhatsAppService::STATUS_LABELS[$job->status] ?? $job->status,
                    'tracking_url' => $trackingUrl,
                    'whatsapp_guest_url' => $wa->buildWhatsAppLink($job->customer?->phone, $msg),
                ]);
            });

        return response()->json(['data' => $rows]);
    }

    public function updateJob(
        Request $request,
        string $projectId,
        string $jobId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        AutoProJobService $service,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $job = $ws->jobs()->whereKey($jobId)->firstOrFail();

        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(AutoProJobService::ACTIVE_STATUSES)],
            'mechanic_id' => ['sometimes', 'nullable', 'uuid'],
            'bay_id' => ['sometimes', 'nullable', 'uuid'],
            'diagnosis_notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'note' => ['sometimes', 'nullable', 'string', 'max:500'],
            'preferred_date' => ['sometimes', 'date_format:Y-m-d'],
            'time_slot_id' => ['sometimes', 'uuid'],
            'mark_paid' => ['sometimes', 'boolean'],
            'notify_whatsapp' => ['sometimes', 'boolean'],
        ]);

        try {
            $updated = $service->updateJob($job, $validated, $request->user()->name ?: 'Pemilik Bengkel');
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], $e->getCode() === 409 ? 409 : 422);
        }

        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $slug = $pub?->slug ?: $projectId;
        $trackingUrl = $spaBase.'/autopro/'.$slug.'/jejak/'.$updated->tracking_token;

        $notif = null;
        if (($validated['notify_whatsapp'] ?? true) === true) {
            $event = match ($updated->status) {
                'confirmed' => 'confirmed',
                'ready_for_pickup' => 'ready_for_pickup',
                default => 'status_update',
            };
            $notif = $wa->dispatchJobNotification($ws, $updated, $event, $trackingUrl);
        }

        return response()->json([
            'job' => array_merge($updated->toArray(), [
                'status_label' => AutoProWhatsAppService::STATUS_LABELS[$updated->status] ?? $updated->status,
                'tracking_url' => $trackingUrl,
            ]),
            'notification' => $notif,
        ]);
    }

    public function createQuotation(
        Request $request,
        string $projectId,
        string $jobId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        AutoProJobService $service,
        AutoProWhatsAppService $wa,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $job = $ws->jobs()->whereKey($jobId)->firstOrFail();

        $validated = $request->validate([
            'valid_until' => ['nullable', 'date_format:Y-m-d'],
            'workshop_note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1', 'max:40'],
            'items.*.item_type' => ['required', Rule::in(['inspection', 'labour', 'part', 'addon'])],
            'items.*.part_code' => ['nullable', 'string', 'max:60'],
            'items.*.label' => ['required', 'string', 'max:180'],
            'items.*.qty' => ['required', 'integer', 'min:1', 'max:999'],
            'items.*.unit_price_sen' => ['required', 'integer', 'min:0', 'max:100000000'],
        ]);

        $quote = $service->createQuotationVersion(
            $job,
            $validated['items'],
            $validated['valid_until'] ?? null,
            $validated['workshop_note'] ?? null,
            $request->user()->name ?: 'Pemilik Bengkel',
        );

        $freshJob = $job->fresh(['customer', 'vehicle', 'package']);
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $pub = SitePublication::query()->where('project_id', $projectId)->first();
        $slug = $pub?->slug ?: $projectId;
        $trackingUrl = $spaBase.'/autopro/'.$slug.'/jejak/'.$freshJob->tracking_token;
        $notif = $wa->dispatchJobNotification($ws, $freshJob, 'quote_approval_request', $trackingUrl, (int) $quote->total_sen);

        return response()->json([
            'quotation' => $quote,
            'notification' => $notif,
        ], 201);
    }

    public function indexNotificationLogs(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $ws = $this->resolveAuthorizedWorkshop($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $ws->notificationLogs()->orderByDesc('created_at')->limit(100)->get(),
        ]);
    }

    private function resolveAuthorizedWorkshop(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): AutoProWorkshop {
        $user = $request->user();
        $tenant = $tenantResolver->requireForUser($user);
        $entitlements->assertAllowed($tenant->id);
        $authorizer->assertUserOwnsProjectId($user, $projectId);

        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        $ws = AutoProWorkshop::query()->firstOrCreate(
            ['project_id' => $project->project_id],
            [
                'tenant_id' => $tenant->id,
                'workshop_name' => $project->display_name ?: 'AutoPro Garage',
                'tagline' => 'Bengkel Servis & Pembaikan Kereta',
                'primary_color' => '#F06418',
                'hero_title' => 'Pembaikan Kereta Lebih Mudah & Telus',
                'hero_subtitle' => 'Tempah pemeriksaan, dapatkan anggaran kos dan pantau status servis kenderaan anda.',
                'operating_days' => 'Isnin – Sabtu',
                'operating_hours' => '9.00 pagi – 6.00 petang',
                'service_areas' => 'Bandar dan kawasan sekitar',
                'max_daily_vehicles' => 12,
                'template_version' => AutoProStorefrontRenderer::TEMPLATE_VERSION,
                'status' => 'active',
            ],
        );

        if (! $ws->categories()->exists()) {
            $this->seedDefaults($ws);
        }

        return $ws;
    }

    private function seedDefaults(AutoProWorkshop $ws): void
    {
        $cats = [
            ['name' => 'Servis Berkala', 'slug' => 'servis-berkala', 'description' => 'Servis mengikut jadual untuk prestasi enjin yang optimum.', 'icon_key' => 'wrench', 'sort_order' => 1, 'image_url' => '/images/autopro/service-periodic.jpg'],
            ['name' => 'Pemeriksaan & Diagnostik', 'slug' => 'pemeriksaan-diagnostik', 'description' => 'Pengesanan masalah dengan peralatan diagnostik moden.', 'icon_key' => 'laptop', 'sort_order' => 2, 'image_url' => '/images/autopro/service-diagnostic.jpg'],
            ['name' => 'Sistem Brek & Suspensi', 'slug' => 'brek-suspensi', 'description' => 'Servis dan pembaikan brek, absorber serta sistem suspensi.', 'icon_key' => 'disc', 'sort_order' => 3, 'image_url' => '/images/autopro/service-brake.jpg'],
            ['name' => 'Enjin & Penyaman Udara', 'slug' => 'enjin-aircond', 'description' => 'Pemeriksaan, penyelenggaraan dan pembaikan sistem aircond.', 'icon_key' => 'snowflake', 'sort_order' => 4, 'image_url' => '/images/autopro/service-engine-ac.jpg'],
        ];
        $catMap = [];
        foreach ($cats as $c) {
            $row = AutoProServiceCategory::query()->firstOrCreate(
                ['workshop_id' => $ws->id, 'slug' => $c['slug']],
                array_merge($c, ['workshop_id' => $ws->id]),
            );
            $catMap[$c['slug']] = $row->id;
        }

        $pkgs = [
            ['category_id' => $catMap['servis-berkala'], 'name' => 'Servis Berkala (Minyak & Penapis)', 'slug' => 'servis-berkala', 'description' => 'Tukar minyak enjin, penapis minyak dan pemeriksaan 20-poin.', 'price_type' => 'starting_from', 'base_price_sen' => 18000, 'estimated_minutes' => 60, 'confirmation_mode' => 'auto_confirm', 'sort_order' => 1],
            ['category_id' => $catMap['pemeriksaan-diagnostik'], 'name' => 'Pemeriksaan & Diagnostic Scan', 'slug' => 'diagnostic-scan', 'description' => 'Imbasan OBD & semakan amaran dashboard sebelum pembaikan.', 'price_type' => 'inspection', 'base_price_sen' => 6000, 'estimated_minutes' => 45, 'confirmation_mode' => 'owner_approval', 'sort_order' => 2],
            ['category_id' => $catMap['brek-suspensi'], 'name' => 'Pemeriksaan Brek & Suspensi', 'slug' => 'brek-suspensi', 'description' => 'Semakan brake pad, disc, absorber dan sistem suspensi.', 'price_type' => 'inspection', 'base_price_sen' => 5000, 'estimated_minutes' => 60, 'confirmation_mode' => 'owner_approval', 'sort_order' => 3],
            ['category_id' => $catMap['enjin-aircond'], 'name' => 'Pemeriksaan Enjin & Aircond', 'slug' => 'enjin-aircond', 'description' => 'Diagnosis overheating, kebocoran enjin dan aircond kurang sejuk.', 'price_type' => 'inspection', 'base_price_sen' => 6000, 'estimated_minutes' => 60, 'confirmation_mode' => 'owner_approval', 'sort_order' => 4],
        ];
        foreach ($pkgs as $p) {
            AutoProServicePackage::query()->firstOrCreate(
                ['workshop_id' => $ws->id, 'slug' => $p['slug']],
                array_merge($p, ['workshop_id' => $ws->id]),
            );
        }

        if (! $ws->timeSlots()->exists()) {
            foreach ([
                ['label' => '9.00 pagi', 'start_time' => '09:00', 'end_time' => '11:00', 'capacity' => 2, 'sort_order' => 1],
                ['label' => '11.00 pagi', 'start_time' => '11:00', 'end_time' => '13:00', 'capacity' => 2, 'sort_order' => 2],
                ['label' => '2.00 ptg', 'start_time' => '14:00', 'end_time' => '16:00', 'capacity' => 2, 'sort_order' => 3],
                ['label' => '4.00 ptg', 'start_time' => '16:00', 'end_time' => '18:00', 'capacity' => 2, 'sort_order' => 4],
            ] as $s) {
                AutoProTimeSlot::query()->create(array_merge($s, ['workshop_id' => $ws->id]));
            }
        }

        if (! $ws->mechanics()->exists()) {
            AutoProMechanic::query()->create(['workshop_id' => $ws->id, 'name' => 'En. Faizal', 'specialty' => 'Enjin & Diagnostik']);
            AutoProMechanic::query()->create(['workshop_id' => $ws->id, 'name' => 'En. Hafiz', 'specialty' => 'Brek, Suspensi & Aircond']);
        }
        if (! $ws->workBays()->exists()) {
            AutoProWorkBay::query()->create(['workshop_id' => $ws->id, 'name' => 'Bay 1 (Servis Pantas)', 'bay_type' => 'Servis Umum', 'sort_order' => 1]);
            AutoProWorkBay::query()->create(['workshop_id' => $ws->id, 'name' => 'Bay 2 (Lift Pembaikan)', 'bay_type' => 'Diagnostik & Pembaikan', 'sort_order' => 2]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeWorkshop(AutoProWorkshop $ws, AutoProWhatsAppService $wa): array
    {
        $pub = SitePublication::query()->where('project_id', $ws->project_id)->first();

        return array_merge($ws->toArray(), [
            'has_fonnte_token' => $ws->hasFonnteToken(),
            'wa_templates_json' => $wa->mergedTemplates($ws),
            'published_slug' => $pub?->slug,
            'published_url' => $pub ? $pub->publicBaseUrl().'/' : null,
        ]);
    }
}
