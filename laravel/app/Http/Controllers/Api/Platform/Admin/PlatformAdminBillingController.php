<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\BillingCheckoutSession;
use App\Models\BillingWebhookEvent;
use App\Models\Tenant;
use App\Services\Billing\BillingCatalogService;
use App\Services\Billing\PayPal\PayPalLiveProvider;
use App\Services\Billing\PayPal\PayPalPlanSyncService;
use App\Services\Billing\PayPal\PayPalSandboxProvider;
use App\Services\Billing\PayPal\PayPalWebhookProcessor;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformPaymentTransactionQuery;
use App\Support\Platform\PlatformPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PlatformAdminBillingController extends Controller // pragma: allowlist secret
{
    public function checkoutSessions(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = BillingCheckoutSession::query()->orderByDesc('created_at');
        foreach (['tenant_id', 'status', 'payment_provider'] as $field) {
            if ($request->filled($field)) {
                $query->where($field, $request->query($field));
            }
        }
        if ($request->filled('from')) {
            $query->where('created_at', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->where('created_at', '<=', $request->query('to'));
        }

        $paginator = $query->paginate($perPage);
        $items = collect($paginator->items());
        $tenantIds = $items->pluck('tenant_id')->filter()->unique()->values()->all();
        $tenantsById = $tenantIds === []
            ? collect()
            : Tenant::query()->whereIn('id', $tenantIds)->get(['id', 'name', 'slug'])->keyBy('id');

        return response()->json([
            'data' => $items->map(function (BillingCheckoutSession $s) use ($tenantsById): array {
                $tenant = $tenantsById->get($s->tenant_id);

                return [
                    'id' => $s->id,
                    'tenant_id' => $s->tenant_id,
                    'tenant_name' => $tenant?->name,
                    'tenant_slug' => $tenant?->slug,
                    'plan_code' => $s->plan_code,
                    'status' => $s->status,
                    'payment_provider' => $s->payment_provider,
                    'provider_subscription_id' => $s->provider_subscription_id,
                    'expires_at' => $s->expires_at?->toIso8601String(),
                    'completed_at' => $s->completed_at?->toIso8601String(),
                    'created_at' => $s->created_at?->toIso8601String(),
                ];
            })->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function webhookEvents(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = BillingWebhookEvent::query()->orderByDesc('created_at');
        if ($request->filled('payment_provider')) {
            $query->where('payment_provider', $request->query('payment_provider'));
        }
        if ($request->filled('status')) {
            $query->where('processing_status', $request->query('status'));
        }
        if ($request->filled('event_type')) {
            $query->where('event_type', $request->query('event_type'));
        }
        if ($request->filled('from')) {
            $query->where('created_at', '>=', $request->query('from'));
        }
        if ($request->filled('to')) {
            $query->where('created_at', '<=', $request->query('to'));
        }

        $paginator = $query->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (BillingWebhookEvent $e) => [
                'id' => $e->id,
                'payment_provider' => $e->payment_provider,
                'provider_event_id' => $e->provider_event_id,
                'event_type' => $e->event_type,
                'processing_status' => $e->processing_status,
                'payload_summary' => $e->payload_summary,
                'processed_at' => $e->processed_at?->toIso8601String(),
                'created_at' => $e->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function replayWebhook(
        Request $request,
        string $id,
        PayPalWebhookProcessor $processor,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        PayPalSandboxProvider $sandbox,
        PayPalLiveProvider $live,
    ): JsonResponse {
        $authorizer->authorize($request->user(), PlatformPermission::BillingWebhooksReplay);
        $event = BillingWebhookEvent::query()->whereKey($id)->firstOrFail();
        $provider = $event->payment_provider === 'paypal_live' ? $live : $sandbox;

        $result = DB::transaction(function () use ($processor, $event, $provider, $audit, $request): array {
            $outcome = $processor->replayStoredEvent($event, $provider);
            $audit->recordBillingWebhookReplayed($request->user(), $event->id, [
                'outcome' => $outcome['outcome'],
                'event_type' => $event->event_type,
                'payment_provider' => $event->payment_provider,
            ]);

            return $outcome;
        });

        return response()->json(['data' => $result]);
    }

    public function showPlanCatalog(Request $request, BillingCatalogService $catalog): JsonResponse
    {
        $catalogScope = (string) $request->query('catalog', 'live');
        if (! in_array($catalogScope, ['sandbox', 'live'], true)) {
            return response()->json(['message' => 'Katalog tidak sah.'], 422);
        }

        return response()->json([
            'data' => $catalog->listOperatorPlanCatalog($catalogScope === 'sandbox'),
            'meta' => [
                'catalog' => $catalogScope,
            ],
        ]);
    }

    public function updatePlanCatalog(
        Request $request,
        string $planCode,
        BillingCatalogService $catalog,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $catalogScope = (string) $request->query('catalog', 'live');
        if (! in_array($catalogScope, ['sandbox', 'live'], true)) {
            return response()->json(['message' => 'Katalog tidak sah.'], 422);
        }
        $sandbox = $catalogScope === 'sandbox';
        $authorizer->authorize(
            $request->user(),
            $sandbox ? PlatformPermission::BillingCatalogSandboxWrite : PlatformPermission::BillingCatalogLiveWrite,
        );

        $validated = $request->validate([
            'display_name' => ['required', 'string', 'max:120'],
            'currency' => ['sometimes', 'string', 'size:3'],
            'prices' => ['required', 'array'],
            'prices.monthly' => ['nullable', 'regex:/^\d+(\.\d{1,2})?$/'],
            'prices.yearly' => ['nullable', 'regex:/^\d+(\.\d{1,2})?$/'],
            'prices.two_years' => ['nullable', 'regex:/^\d+(\.\d{1,2})?$/'],
            'prices.three_years' => ['nullable', 'regex:/^\d+(\.\d{1,2})?$/'],
        ]);

        $currency = Str::upper((string) ($validated['currency'] ?? ($sandbox ? 'MYR' : config('billing.operator_catalog_currency_live', 'MYR'))));

        $result = DB::transaction(function () use ($catalog, $planCode, $validated, $currency, $sandbox, $audit, $request): array {
            $result = $catalog->upsertOperatorPlanCatalog(
                $planCode,
                (string) $validated['display_name'],
                (array) $validated['prices'],
                $currency,
                $sandbox,
            );
            $payload = [
                'plan_code' => $planCode,
                'display_name' => $result['display_name'],
                'currency' => $currency,
                'updated_price_keys' => $result['updated_price_keys'],
                'sandbox_test_only' => $sandbox,
            ];
            if ($sandbox) {
                $audit->recordBillingSandboxCatalogUpdated($request->user(), $payload);
            } else {
                $audit->recordBillingLiveCatalogUpdated($request->user(), $payload);
            }

            return $result;
        });

        $plans = $catalog->listOperatorPlanCatalog($sandbox);
        $row = collect($plans)->firstWhere('plan_code', $planCode);

        return response()->json([
            'data' => $row ?? $result,
        ]);
    }

    public function upsertSandboxGrowMonthly(
        Request $request,
        BillingCatalogService $catalog,
        PlatformAuditRecorder $audit,
    ): JsonResponse {
        $validated = $request->validate([
            'amount' => ['required', 'regex:/^\d+(\.\d{1,2})?$/'],
            'currency' => ['required', 'string', 'size:3'],
        ]);

        $row = DB::transaction(function () use ($catalog, $validated, $audit, $request) {
            $row = $catalog->upsertSandboxGrowMonthly((string) $validated['amount'], (string) $validated['currency']);
            $audit->recordBillingSandboxCatalogUpdated($request->user(), [
                'catalog_row_id' => $row->id,
                'plan_code' => $row->plan_code,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'sandbox_test_only' => true,
            ]);

            return $row;
        });

        return response()->json([
            'data' => [
                'id' => $row->id,
                'plan_code' => $row->plan_code,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'sandbox_test_only' => true,
            ],
        ]);
    }

    public function upsertLiveGrowMonthly(
        Request $request,
        BillingCatalogService $catalog,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        PayPalPlanSyncService $payPalSync,
    ): JsonResponse {
        $authorizer->authorize($request->user(), PlatformPermission::BillingCatalogLiveWrite);
        $validated = $request->validate([
            'amount' => ['required', 'regex:/^\d+(\.\d{1,2})?$/'],
            'currency' => ['required', 'string', 'size:3'],
        ]);

        $row = DB::transaction(function () use ($catalog, $validated, $audit, $request) {
            $row = $catalog->upsertLiveGrowMonthly((string) $validated['amount'], (string) $validated['currency']);
            $audit->recordBillingLiveCatalogUpdated($request->user(), [
                'catalog_row_id' => $row->id,
                'plan_code' => $row->plan_code,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'sandbox_test_only' => false,
            ]);

            return $row;
        });

        // Auto-sync new PayPal Billing Plan right after saving in Admin
        $row = $payPalSync->syncCatalogPrice($row);

        return response()->json([
            'data' => [
                'id' => $row->id,
                'plan_code' => $row->plan_code,
                'amount' => (string) $row->amount,
                'currency' => $row->currency,
                'sandbox_test_only' => false,
                'paypal_product_id' => $row->paypal_product_id,
                'paypal_plan_id' => $row->paypal_plan_id,
                'paypal_sync_status' => $row->paypal_sync_status,
                'paypal_sync_error' => $row->paypal_sync_error,
                'paypal_synced_at' => $row->paypal_synced_at?->toIso8601String(),
            ],
        ]);
    }

    public function paymentTransactions(Request $request, PlatformPaymentTransactionQuery $query): JsonResponse
    {
        $filters = $request->only(['gateway', 'status', 'from', 'to', 'tenant_id', 'reference', 'source', 'q', 'page']);
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $query->paginate($filters, $perPage);

        return response()->json([
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }
}
