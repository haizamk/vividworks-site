<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\TenantMembership;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformCustomerUserService;
use App\Support\Platform\PlatformPermission;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAdminUsersController extends Controller // pragma: allowlist secret
{
    public function index(Request $request): JsonResponse
    {
        $query = User::query()->withCount('tenantMemberships');
        if ($request->filled('email')) {
            $query->whereRaw('LOWER(email) LIKE ?', ['%'.strtolower((string) $request->query('email')).'%']);
        }
        if ($request->filled('user_id')) {
            $query->whereKey($request->query('user_id'));
        }
        if ($request->filled('account_status')) {
            $query->where('account_status', $request->query('account_status'));
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $query->orderByDesc('created_at')->paginate($perPage);

        $data = collect($paginator->items())->map(fn (User $user) => $this->userPayload($user, (int) $user->tenant_memberships_count));

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function show(Request $request, string $userId, PlatformAuditRecorder $audit, PlatformAuthorizer $authorizer): JsonResponse
    {
        $user = User::query()->whereKey($userId)->firstOrFail();
        $this->maybeRecordSupportCustomerView($request, $audit, $authorizer, $user);

        $memberships = TenantMembership::query()
            ->with('tenant:id,name,status')
            ->where('user_id', $user->id)
            ->get()
            ->map(fn (TenantMembership $m) => [
                'membership_id' => $m->id,
                'tenant_id' => $m->tenant_id,
                'tenant_name' => $m->tenant?->name,
                'tenant_status' => $m->tenant?->status,
                'role' => $m->role,
                'joined_at' => $m->joined_at?->toIso8601String(),
            ]);

        return response()->json([
            'data' => array_merge($this->userPayload($user, $memberships->count()), [
                'tenant_memberships' => $memberships,
            ]),
        ]);
    }

    public function update(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $updated = $service->updateProfile($request->user(), $user, $validated['name']);

        return response()->json(['data' => $this->userPayload($updated, 0)]);
    }

    public function suspend(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $reason = $request->validate(['reason' => ['sometimes', 'string', 'max:500']])['reason'] ?? null;
        $updated = $service->suspend($request->user(), $user, $reason);

        return response()->json(['data' => $this->userPayload($updated, 0)]);
    }

    public function unsuspend(Request $request, string $userId, PlatformCustomerUserService $service, PlatformAuthorizer $authorizer): JsonResponse
    {
        $authorizer->authorize($request->user(), PlatformPermission::UsersManage);
        $user = User::query()->whereKey($userId)->firstOrFail();
        $reason = $request->validate(['reason' => ['sometimes', 'string', 'max:500']])['reason'] ?? null;
        $updated = $service->unsuspend($request->user(), $user, $reason);

        return response()->json(['data' => $this->userPayload($updated, 0)]);
    }

    /**
     * @return array<string, mixed>
     */
    private function userPayload(User $user, int $tenantCount): array
    {
        return [
            'id' => $user->getKey(),
            'email' => $user->email,
            'name' => $user->name,
            'account_status' => $user->getAttribute('account_status') ?? 'active',
            'email_verified' => $user->email_verified_at !== null,
            'created_at' => $user->created_at?->toIso8601String(),
            'tenant_count' => $tenantCount,
        ];
    }

    private function maybeRecordSupportCustomerView(
        Request $request,
        PlatformAuditRecorder $audit,
        PlatformAuthorizer $authorizer,
        User $target,
    ): void {
        $role = $authorizer->roleForUser($request->user());
        if ($role === PlatformRole::Support) {
            $audit->recordSupportCustomerViewed($request->user(), $target);
        }
    }
}
