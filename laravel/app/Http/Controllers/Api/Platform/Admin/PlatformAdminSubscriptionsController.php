<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\Billing\TenantSubscriptionAdminService; // pragma: allowlist secret
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Support\Platform\PlatformPermission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PlatformAdminSubscriptionsController extends Controller // pragma: allowlist secret
{
    public function index(Request $request, string $tenantId): JsonResponse
    {
        Tenant::query()->whereKey($tenantId)->firstOrFail();

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = Subscription::query()
            ->where('tenant_id', $tenantId)
            ->orderByDesc('created_at')
            ->paginate($perPage);

        return response()->json([
            'data' => collect($paginator->items())->map(fn (Subscription $s) => [
                'id' => $s->id,
                'tenant_id' => $s->tenant_id,
                'plan_code' => $s->plan_code,
                'status' => $s->status,
                'starts_at' => $s->starts_at?->toIso8601String(),
                'ends_at' => $s->ends_at?->toIso8601String(),
                'payment_provider' => $s->payment_provider,
                'provider_subscription_id' => $s->provider_subscription_id,
                'created_at' => $s->created_at?->toIso8601String(),
            ])->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function adjust(
        Request $request,
        string $tenantId,
        TenantSubscriptionAdminService $adminService, // pragma: allowlist secret
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $authorizer->authorize($request->user(), PlatformPermission::SubscriptionsManage);
        $tenant = Tenant::query()->whereKey($tenantId)->firstOrFail();
        $validated = $request->validate([
            'operation' => ['required', 'string'],
            'reason' => ['sometimes', 'string', 'max:500'],
        ]);

        $subscription = DB::transaction(function () use ($adminService, $request, $tenant, $validated, $audit): Subscription { // pragma: allowlist secret
            $subscription = $adminService->adjust($request->user(), $tenant, $validated); // pragma: allowlist secret
            $audit->recordBillingSubscriptionAdjusted($request->user(), $tenant->id, [
                'operation' => $validated['operation'],
                'subscription_id' => $subscription->id,
                'plan_code' => $subscription->plan_code,
                'reason' => $validated['reason'] ?? null,
            ]);

            return $subscription;
        });

        return response()->json(['data' => [
            'id' => $subscription->id,
            'status' => $subscription->status,
            'ends_at' => $subscription->ends_at?->toIso8601String(),
        ]]);
    }
}
