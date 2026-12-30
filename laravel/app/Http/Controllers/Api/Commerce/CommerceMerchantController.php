<?php

namespace App\Http\Controllers\Api\Commerce;

use App\Http\Controllers\Controller;
use App\Models\Commerce\CommerceCategory;
use App\Models\Commerce\CommerceCoupon;
use App\Models\Commerce\CommerceCustomer;
use App\Models\Commerce\CommerceOrder;
use App\Models\Commerce\CommerceProduct;
use App\Models\Commerce\CommerceStore;
use App\Models\Project;
use App\Models\SitePublication;
use App\Models\SiteRelease;
use App\Services\Commerce\CommerceEntitlementService;
use App\Services\Commerce\KedaiModenStorefrontRenderer;
use App\Services\Commerce\SajianModenStorefrontRenderer;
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
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class CommerceMerchantController extends Controller
{
    public function status(
        Request $request,
        PersonalTenantResolver $tenantResolver,
        CommerceEntitlementService $entitlements,
        SuiteSlotService $suiteSlots,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $entitlement = $entitlements->forTenant($tenant->id);
        $tablesReady = Schema::hasTable('commerce_stores');

        $projectId = trim((string) $request->query('project_id', ''));
        $storeSummary = null;
        if ($tablesReady && $entitlement['allowed'] && $projectId !== '') {
            $store = CommerceStore::query()
                ->where('tenant_id', $tenant->id)
                ->where('project_id', $projectId)
                ->first();
            if ($store !== null) {
                $storeSummary = [
                    'id' => $store->id,
                    'store_name' => $store->store_name,
                    'status' => $store->status,
                    'products_count' => $store->products()->count(),
                    'orders_count' => $store->orders()->count(),
                    'customers_count' => $store->customers()->count(),
                ];
            }
        }

        return response()->json([
            'enabled' => $entitlement['enabled'] && $tablesReady,
            'allowed' => $entitlement['allowed'] && $tablesReady,
            'plan_code' => $entitlement['plan_code'],
            'max_products' => $entitlement['max_products'],
            'suite_slots' => $suiteSlots->summaryForTenant($tenant->id),
            'modules' => config('commerce.modules', []),
            'store' => $storeSummary,
        ]);
    }

    public function showStore(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json($this->serializeStore($store));
    }

    public function updateStore(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        $validated = $request->validate([
            'store_name' => ['sometimes', 'string', 'min:2', 'max:180'],
            'store_logo_url' => ['nullable', 'url', 'max:2000'],
            'primary_color' => ['sometimes', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'hero_title' => ['nullable', 'string', 'max:180'],
            'hero_subtitle' => ['nullable', 'string', 'max:320'],
            'hero_image_url' => ['nullable', 'url', 'max:2000'],
            'operating_hours' => ['nullable', 'string', 'max:180'],
            'whatsapp_number' => ['nullable', 'string', 'max:32'],
            'whatsapp_order_enabled' => ['sometimes', 'boolean'],
            'online_payment_enabled' => ['sometimes', 'boolean'],
            'payment_provider' => ['nullable', Rule::in(['toyyibpay', 'billplz'])],
            'payment_sandbox' => ['sometimes', 'boolean'],
            'payment_credentials' => ['sometimes', 'nullable', 'array'],
            'payment_credentials.user_secret_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.category_code' => ['nullable', 'string', 'max:120'],
            'payment_credentials.api_key' => ['nullable', 'string', 'max:255'],
            'payment_credentials.collection_id' => ['nullable', 'string', 'max:120'],
            'payment_credentials.x_signature_key' => ['nullable', 'string', 'max:255'],
            'shipping_west_my_sen' => ['sometimes', 'integer', 'min:0', 'max:500000'],
            'shipping_east_my_sen' => ['sometimes', 'integer', 'min:0', 'max:500000'],
            'free_shipping_min_sen' => ['nullable', 'integer', 'min:0', 'max:5000000'],
            'cod_enabled' => ['sometimes', 'boolean'],
            'cod_fee_sen' => ['sometimes', 'integer', 'min:0', 'max:500000'],
            'pickup_enabled' => ['sometimes', 'boolean'],
            'pickup_address' => ['nullable', 'string', 'max:1000'],
            'meta_pixel_id' => ['nullable', 'string', 'max:64'],
            'tiktok_pixel_id' => ['nullable', 'string', 'max:64'],
            'ga4_measurement_id' => ['nullable', 'string', 'max:64'],
            'status' => ['sometimes', Rule::in(['active', 'paused'])],
        ]);

        if (array_key_exists('payment_credentials', $validated)) {
            $incoming = is_array($validated['payment_credentials']) ? $validated['payment_credentials'] : [];
            $existing = is_array($store->payment_credentials_encrypted) ? $store->payment_credentials_encrypted : [];
            foreach ($incoming as $k => $v) {
                $trimmed = is_string($v) ? trim($v) : '';
                if ($trimmed !== '') {
                    $existing[$k] = $trimmed;
                }
            }
            $store->payment_credentials_encrypted = $existing === [] ? null : $existing;
            unset($validated['payment_credentials']);
        }

        $store->fill($validated);
        $store->save();

        return response()->json($this->serializeStore($store->fresh()));
    }

    public function publishStore(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
        SuiteSlotService $suiteSlots,
        KedaiModenStorefrontRenderer $renderer,
        SajianModenStorefrontRenderer $sajianRenderer,
        SitePublishDeliveryCoordinator $deliveryCoordinator,
        SitePublicationActivator $publicationActivator,
        TenantDiskUsageService $diskUsageService,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $tenant = $tenantResolver->requireForUser($request->user());
        $suiteSlots->assertCanActivateSuiteProject($tenant->id, $projectId);

        $existingPub = SitePublication::query()->where('project_id', $projectId)->first();
        $slugInput = trim((string) ($request->input('slug') ?? ($existingPub?->slug ?? '')));
        if ($slugInput === '') {
            return response()->json([
                'message' => 'Sila masukkan subdomain kedai (contoh: kedai-anda) untuk diterbitkan.',
            ], 422);
        }

        $normalized = SitePublishSlug::normalize($slugInput);
        if ($normalized === null) {
            return response()->json([
                'message' => 'Subdomain tidak sah atau telah dikhaskan. Gunakan huruf kecil, nombor, dan sempang.',
            ], 422);
        }
        $slug = SitePublishSlug::withPublicationPrefix($normalized);

        $template = trim((string) $request->input('template', 'kedai-moden'));
        if (! in_array($template, ['kedai-moden', 'sajian-moden'], true)) {
            $template = 'kedai-moden';
        }

        $apiBase = rtrim((string) config('app.url'), '/');
        $html = $template === 'sajian-moden'
            ? $sajianRenderer->renderHtml($store, $slug, $apiBase)
            : $renderer->renderHtml($store, $slug, $apiBase);
        $sha = hash('sha256', $html);
        $bytes = strlen($html);

        $manifest = [
            'schema_version' => '1.0',
            'template' => $template.'-v1',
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
        $releaseAttributes = [
            'id' => $releaseId,
            'tenant_id' => $tenant->id,
            'project_id' => $projectId,
            'generation_id' => $store->id,
            'output_sha256' => $sha,
            'manifest' => $manifest,
            'storage_prefix' => $prefix,
            'created_by_user_id' => $request->user()->id,
        ];
        if (Schema::hasColumn('site_releases', 'total_bytes')) {
            $releaseAttributes['total_bytes'] = $totalBytes;
        }

        $release = SiteRelease::query()->create($releaseAttributes);

        try {
            $diskUsageService->applyDiskDelta($tenant->id, $totalBytes);
        } catch (Throwable $exception) {
            Log::warning('commerce.publish_disk_delta_failed', [
                'tenant_id' => $tenant->id,
                'release_id' => $release->id,
                'message' => $exception->getMessage(),
            ]);
        }

        $deliveryCoordinator->afterReleaseCreated($release);
        $publication = $publicationActivator->activate($request->user(), $projectId, $slug, $release);

        return response()->json([
            'published' => true,
            'template' => $template.'-v1',
            'release_id' => $release->id,
            'slug' => $publication->slug,
            'site_url' => $publication->publicBaseUrl().'/',
        ], 201);
    }

    public function indexCategories(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $store->categories()->orderBy('sort_order')->orderBy('name')->get(),
        ]);
    }

    public function storeCategory(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:120'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $slug = $this->uniqueSlug(CommerceCategory::class, $store->id, $validated['name']);
        $category = $store->categories()->create([
            'name' => trim($validated['name']),
            'slug' => $slug,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return response()->json($category, 201);
    }

    public function updateCategory(
        Request $request,
        string $projectId,
        string $categoryId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $category = $store->categories()->findOrFail($categoryId);
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'min:1', 'max:120'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:9999'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $category->fill($validated)->save();

        return response()->json($category->fresh());
    }

    public function destroyCategory(
        Request $request,
        string $projectId,
        string $categoryId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $store->categories()->findOrFail($categoryId)->delete();

        return response()->json(['deleted' => true]);
    }

    public function indexProducts(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $products = $store->products()
            ->with('category:id,name,slug')
            ->orderBy('sort_order')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['data' => $products]);
    }

    public function storeProduct(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $tenant = $tenantResolver->requireForUser($request->user());
        $entitlement = $entitlements->assertAllowed($tenant->id);
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        if ($store->products()->count() >= $entitlement['max_products']) {
            return response()->json([
                'message' => "Had maksimum {$entitlement['max_products']} produk untuk pelan anda telah dicapai.",
            ], 422);
        }

        $validated = $this->validateProductPayload($request, $store->id, true);
        $validated['slug'] = $this->uniqueSlug(CommerceProduct::class, $store->id, (string) $validated['name']);
        $product = $store->products()->create($validated);

        return response()->json($product->load('category:id,name,slug'), 201);
    }

    public function updateProduct(
        Request $request,
        string $projectId,
        string $productId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $product = $store->products()->findOrFail($productId);
        $validated = $this->validateProductPayload($request, $store->id, false);
        $product->fill($validated)->save();

        return response()->json($product->fresh()->load('category:id,name,slug'));
    }

    public function destroyProduct(
        Request $request,
        string $projectId,
        string $productId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $store->products()->findOrFail($productId)->delete();

        return response()->json(['deleted' => true]);
    }

    public function indexCoupons(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);

        return response()->json([
            'data' => $store->coupons()->orderByDesc('created_at')->get(),
        ]);
    }

    public function storeCoupon(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $validated = $request->validate([
            'code' => ['required', 'string', 'min:2', 'max:40'],
            'discount_type' => ['required', Rule::in(['percent', 'fixed_sen'])],
            'discount_value' => ['required', 'integer', 'min:1', 'max:5000000'],
            'min_order_sen' => ['sometimes', 'integer', 'min:0', 'max:50000000'],
            'max_uses' => ['nullable', 'integer', 'min:1', 'max:1000000'],
            'expires_at' => ['nullable', 'date'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $code = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', $validated['code']) ?: '');
        if ($code === '') {
            return response()->json(['message' => 'Kod kupon mesti huruf atau nombor sahaja.'], 422);
        }
        if ($validated['discount_type'] === 'percent' && (int) $validated['discount_value'] > 100) {
            return response()->json(['message' => 'Diskaun peratus tidak boleh melebihi 100%.'], 422);
        }
        if ($store->coupons()->where('code', $code)->exists()) {
            return response()->json(['message' => "Kod kupon {$code} sudah wujud."], 422);
        }

        $coupon = $store->coupons()->create([
            'code' => $code,
            'discount_type' => $validated['discount_type'],
            'discount_value' => (int) $validated['discount_value'],
            'min_order_sen' => (int) ($validated['min_order_sen'] ?? 0),
            'max_uses' => $validated['max_uses'] ?? null,
            'expires_at' => $validated['expires_at'] ?? null,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return response()->json($coupon, 201);
    }

    public function updateCoupon(
        Request $request,
        string $projectId,
        string $couponId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $coupon = $store->coupons()->findOrFail($couponId);
        $validated = $request->validate([
            'is_active' => ['sometimes', 'boolean'],
            'expires_at' => ['nullable', 'date'],
            'max_uses' => ['nullable', 'integer', 'min:1', 'max:1000000'],
        ]);
        $coupon->fill($validated)->save();

        return response()->json($coupon->fresh());
    }

    public function destroyCoupon(
        Request $request,
        string $projectId,
        string $couponId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $store->coupons()->findOrFail($couponId)->delete();

        return response()->json(['deleted' => true]);
    }

    public function indexOrders(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $status = trim((string) $request->query('status', ''));

        $query = $store->orders()->with('items')->orderByDesc('created_at');
        if ($status !== '' && in_array($status, ['pending_payment', 'paid', 'processing', 'shipped', 'completed', 'cancelled'], true)) {
            $query->where('status', $status);
        }

        return response()->json([
            'data' => $query->limit(100)->get(),
        ]);
    }

    public function updateOrder(
        Request $request,
        string $projectId,
        string $orderId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        /** @var CommerceOrder $order */
        $order = $store->orders()->findOrFail($orderId);

        $validated = $request->validate([
            'status' => ['sometimes', Rule::in(['pending_payment', 'paid', 'processing', 'shipped', 'completed', 'cancelled'])],
            'payment_status' => ['sometimes', Rule::in(['unpaid', 'paid', 'failed', 'refunded'])],
            'shipping_courier' => ['nullable', 'string', 'max:64'],
            'shipping_tracking_number' => ['nullable', 'string', 'max:80'],
        ]);

        if (isset($validated['status'])) {
            if ($validated['status'] === 'paid' && $order->paid_at === null) {
                $order->paid_at = now();
                $order->payment_status = 'paid';
            }
            if ($validated['status'] === 'shipped' && $order->shipped_at === null) {
                $order->shipped_at = now();
            }
            if ($validated['status'] === 'completed' && $order->completed_at === null) {
                $order->completed_at = now();
            }
        }

        $order->fill($validated)->save();

        return response()->json($order->fresh()->load('items'));
    }

    public function indexCustomers(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): JsonResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $customers = $store->customers()
            ->orderByDesc('last_order_at')
            ->orderByDesc('created_at')
            ->limit(200)
            ->get();

        return response()->json(['data' => $customers]);
    }

    public function exportCustomersCsv(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): StreamedResponse {
        $store = $this->resolveAuthorizedStore($request, $projectId, $tenantResolver, $authorizer, $entitlements);
        $customers = $store->customers()->orderByDesc('last_order_at')->get();

        $filename = 'pelanggan-'.Str::slug($store->store_name ?: 'kedai').'.csv';

        return response()->streamDownload(function () use ($customers): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                return;
            }
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Nama', 'Telefon', 'Emel', 'Kawasan', 'Jumlah Pesanan', 'Jumlah Belanja (RM)', 'Alamat', 'Nota', 'Pesanan Terakhir']);

            foreach ($customers as $c) {
                /** @var CommerceCustomer $c */
                fputcsv($out, [
                    $this->safeCsv($c->name),
                    $this->safeCsv($c->phone),
                    $this->safeCsv((string) ($c->email ?? '')),
                    $c->region === 'east_my' ? 'Sabah/Sarawak' : 'Semenanjung',
                    $c->orders_count,
                    number_format($c->total_spent_sen / 100, 2, '.', ''),
                    $this->safeCsv((string) ($c->default_address ?? '')),
                    $this->safeCsv((string) ($c->notes ?? '')),
                    $c->last_order_at?->toIso8601String() ?? '',
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function resolveAuthorizedStore(
        Request $request,
        string $projectId,
        PersonalTenantResolver $tenantResolver,
        ProjectAuthorizer $authorizer,
        CommerceEntitlementService $entitlements,
    ): CommerceStore {
        $authorizer->assertUserOwnsProjectId($request->user(), $projectId);
        $tenant = $tenantResolver->requireForUser($request->user());
        $entitlements->assertAllowed($tenant->id);

        $project = Project::query()
            ->where('tenant_id', $tenant->id)
            ->where('project_id', $projectId)
            ->firstOrFail();

        return CommerceStore::query()->firstOrCreate(
            ['project_id' => $project->project_id],
            [
                'tenant_id' => $tenant->id,
                'store_name' => $project->display_name ?: 'Kedai Online',
                'currency' => (string) config('commerce.default_currency', 'MYR'),
                'whatsapp_order_enabled' => true,
                'online_payment_enabled' => false,
                'payment_sandbox' => true,
                'shipping_west_my_sen' => 800,
                'shipping_east_my_sen' => 1500,
                'pickup_enabled' => true,
                'status' => 'active',
            ],
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeStore(CommerceStore $store): array
    {
        return [
            'id' => $store->id,
            'project_id' => $store->project_id,
            'store_name' => $store->store_name,
            'store_logo_url' => $store->store_logo_url,
            'primary_color' => $store->primary_color ?: '#0F6B54',
            'hero_title' => $store->hero_title,
            'hero_subtitle' => $store->hero_subtitle,
            'hero_image_url' => $store->hero_image_url,
            'operating_hours' => $store->operating_hours,
            'currency' => $store->currency,
            'whatsapp_number' => $store->whatsapp_number,
            'whatsapp_order_enabled' => $store->whatsapp_order_enabled,
            'online_payment_enabled' => $store->online_payment_enabled,
            'payment_provider' => $store->payment_provider,
            'payment_sandbox' => $store->payment_sandbox,
            'payment_credentials_configured' => $store->hasPaymentCredentials(),
            'shipping_west_my_sen' => $store->shipping_west_my_sen,
            'shipping_east_my_sen' => $store->shipping_east_my_sen,
            'free_shipping_min_sen' => $store->free_shipping_min_sen,
            'cod_enabled' => $store->cod_enabled,
            'cod_fee_sen' => (int) ($store->cod_fee_sen ?? 0),
            'pickup_enabled' => $store->pickup_enabled,
            'pickup_address' => $store->pickup_address,
            'meta_pixel_id' => $store->meta_pixel_id,
            'tiktok_pixel_id' => $store->tiktok_pixel_id,
            'ga4_measurement_id' => $store->ga4_measurement_id,
            'status' => $store->status,
            'publication' => $this->serializePublication($store->project_id),
            'stats' => [
                'products_count' => $store->products()->count(),
                'orders_count' => $store->orders()->count(),
                'paid_revenue_sen' => (int) $store->orders()->where('payment_status', 'paid')->sum('total_sen'),
                'customers_count' => $store->customers()->count(),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function validateProductPayload(Request $request, string $storeId, bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';

        $validated = $request->validate([
            'category_id' => [
                'nullable',
                'uuid',
                Rule::exists('commerce_categories', 'id')->where('store_id', $storeId),
            ],
            'name' => [$req, 'string', 'min:1', 'max:180'],
            'sku' => ['nullable', 'string', 'max:64'],
            'description' => ['nullable', 'string', 'max:5000'],
            'price_sen' => [$req, 'integer', 'min:0', 'max:50000000'],
            'compare_at_price_sen' => ['nullable', 'integer', 'min:0', 'max:50000000'],
            'stock_qty' => ['nullable', 'integer', 'min:0', 'max:1000000'],
            'track_stock' => ['sometimes', 'boolean'],
            'image_url' => ['nullable', 'url', 'max:2000'],
            'gallery_urls' => ['nullable', 'array', 'max:10'],
            'gallery_urls.*' => ['url', 'max:2000'],
            'variants' => ['nullable', 'array', 'max:20'],
            'variants.*.label' => ['required_with:variants', 'string', 'max:120'],
            'variants.*.price_sen' => ['nullable', 'integer', 'min:0', 'max:50000000'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:999999'],
        ]);

        return $validated;
    }

    /**
     * @param  class-string<CommerceCategory|CommerceProduct>  $modelClass
     */
    private function uniqueSlug(string $modelClass, string $storeId, string $name): string
    {
        $base = Str::slug($name) ?: 'item';
        $candidate = Str::limit($base, 110, '');
        $suffix = 2;

        while ($modelClass::query()->where('store_id', $storeId)->where('slug', $candidate)->exists()) {
            $candidate = Str::limit($base, 100, '').'-'.$suffix;
            $suffix++;
        }

        return $candidate;
    }

    private function safeCsv(string $value): string
    {
        if ($value !== '' && in_array($value[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$value;
        }

        return $value;
    }

    /**
     * @return array{slug: string, site_url: string}|null
     */
    private function serializePublication(string $projectId): ?array
    {
        $pub = SitePublication::query()
            ->where('project_id', $projectId)
            ->whereNotNull('active_release_id')
            ->first();

        if ($pub === null) {
            return null;
        }

        return [
            'slug' => $pub->slug,
            'site_url' => $pub->publicBaseUrl().'/',
        ];
    }
}
