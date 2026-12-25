<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformStaffService;
use App\Support\Platform\PlatformRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PlatformStaffController extends Controller
{
    public function index(
        Request $request,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $filters = [
            'q' => (string) $request->query('q', ''),
            'role' => (string) $request->query('role', ''),
            'status' => (string) $request->query('status', ''),
            'sort' => (string) $request->query('sort', 'created_desc'),
        ];

        $paginator = $service->paginateStaff($perPage, $filters);
        $items = $paginator->getCollection();
        $lastActivityMap = $service->lastActivityMapForUserIds(
            $items->pluck('user_id')->map(static fn ($id): string => (string) $id)->all(),
        );

        return response()->json([
            'data' => $items->map(
                fn (PlatformStaff $staff): array => $this->staffPayload(
                    $staff,
                    $authorizer,
                    $lastActivityMap[(string) $staff->user_id] ?? null,
                ),
            )->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'summary' => $service->summaryCounts(),
            ],
        ]);
    }

    public function show(
        string $staffId,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $staff = $this->resolveStaff($staffId, ['user:id,name,email', 'createdBy:id,name,email', 'deactivatedBy:id,name,email']);
        $lastActivityMap = $service->lastActivityMapForUserIds([(string) $staff->user_id]);
        $role = PlatformRole::tryFromStorage($staff->platform_role);
        $roleDefaults = $role !== null
            ? array_map(static fn ($permission): string => $permission->value, $role->permissions())
            : [];

        $payload = $this->staffPayload(
            $staff,
            $authorizer,
            $lastActivityMap[(string) $staff->user_id] ?? null,
        );

        $payload['role_default_permissions'] = $roleDefaults;
        $payload['created_by'] = $staff->createdBy !== null ? [
            'id' => $staff->createdBy->getKey(),
            'name' => $staff->createdBy->name,
            'email' => $staff->createdBy->email,
        ] : null;
        $payload['deactivated_by'] = $staff->deactivatedBy !== null ? [
            'id' => $staff->deactivatedBy->getKey(),
            'name' => $staff->deactivatedBy->name,
            'email' => $staff->deactivatedBy->email,
        ] : null;
        $payload['recent_activity'] = $service->recentActivityForStaff($staff);

        return response()->json(['data' => $payload]);
    }

    public function store(
        Request $request,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $validated = $request->validate([
            'user_id' => ['sometimes', 'uuid'],
            'email' => ['sometimes', 'string', 'email'],
            'name' => ['sometimes', 'string', 'max:120'],
            'password' => ['sometimes', 'string', 'min:8', 'max:128'],
            'platform_role' => ['required', 'string', 'in:SUPER_ADMIN,ADMIN,BILLING_ADMIN,SUPPORT'], // pragma: allowlist secret
        ]);

        // Allow SUPER_ADMIN to register a brand-new admin directly without customer signup
        if (! empty($validated['email']) && empty($validated['user_id'])) {
            $normalizedEmail = User::normalizeEmail($validated['email']);
            $existingUser = User::findByEmail($normalizedEmail);
            if ($existingUser === null && ! empty($validated['password'])) {
                $existingUser = User::query()->create([
                    'name' => trim((string) ($validated['name'] ?? explode('@', $normalizedEmail)[0])),
                    'email' => $normalizedEmail,
                    'password' => Hash::make($validated['password']),
                ]);
                $existingUser->forceFill(['email_verified_at' => now()])->save();
                $validated['user_id'] = (string) $existingUser->getKey();
            }
        }

        $staff = $service->createStaff($request->user(), $validated);

        return response()->json(['data' => $this->staffPayload($staff, $authorizer)], 201);
    }

    public function update(
        Request $request,
        string $staffId,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $staff = $this->resolveStaff($staffId);

        $allowed = ['name', 'platform_role', 'status'];
        $unknown = array_diff(array_keys($request->all()), $allowed);
        if ($unknown !== []) {
            return response()->json(['message' => 'Unknown fields not permitted.'], 422);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'min:2', 'max:120'],
            'platform_role' => ['sometimes', 'string', 'in:SUPER_ADMIN,ADMIN,BILLING_ADMIN,SUPPORT'], // pragma: allowlist secret
            'status' => ['sometimes', 'string', 'in:active'],
        ]);

        $staff = $service->updateStaff($request->user(), $staff, $validated);

        return response()->json(['data' => $this->staffPayload($staff, $authorizer)]);
    }

    public function updatePermissions(
        Request $request,
        string $staffId,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $staff = $this->resolveStaff($staffId);

        $validated = $request->validate([
            'permissions' => ['required_without:reset_to_role_defaults', 'array'],
            'permissions.*' => ['string'],
            'reset_to_role_defaults' => ['sometimes', 'boolean'],
        ]);

        $reset = (bool) ($validated['reset_to_role_defaults'] ?? false);
        $permissions = isset($validated['permissions']) ? array_values($validated['permissions']) : null;

        $updated = $service->updatePermissions($request->user(), $staff, $permissions, $reset);

        return response()->json(['data' => $this->staffPayload($updated, $authorizer)]);
    }

    public function deactivate(
        Request $request,
        string $staffId,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $staff = $service->deactivateStaff($request->user(), $this->resolveStaff($staffId));

        return response()->json(['data' => $this->staffPayload($staff, $authorizer)]);
    }

    public function reactivate(
        Request $request,
        string $staffId,
        PlatformStaffService $service,
        PlatformAuthorizer $authorizer,
    ): JsonResponse {
        $staff = $service->reactivateStaff($request->user(), $this->resolveStaff($staffId));

        return response()->json(['data' => $this->staffPayload($staff, $authorizer)]);
    }

    public function destroy(
        Request $request,
        string $staffId,
        PlatformStaffService $service,
    ): never {
        $service->attemptDeleteStaff($request->user(), $this->resolveStaff($staffId));
    }

    /**
     * @param  list<string>  $with
     */
    private function resolveStaff(string $staffId, array $with = ['user:id,name,email']): PlatformStaff
    {
        $staff = PlatformStaff::query()->with($with)->whereKey($staffId)->first();
        if ($staff === null) {
            abort(response()->json(['message' => 'Tidak dijumpai.'], 404));
        }

        return $staff;
    }

    /**
     * @return array<string, mixed>
     */
    private function staffPayload(
        PlatformStaff $staff,
        PlatformAuthorizer $authorizer,
        ?string $lastActivityAt = null,
    ): array {
        $staff->loadMissing('user:id,name,email');
        $effective = $authorizer->effectivePermissionValuesForStaff($staff, $staff->user);
        $isProtected = $authorizer->isProtectedSuperAdmin($staff, $staff->user);
        $override = $staff->getAttribute('permissions_override');

        return [
            'id' => $staff->getKey(),
            'user_id' => $staff->user_id,
            'name' => $staff->user?->name,
            'email' => $staff->user?->email,
            'platform_role' => $staff->platform_role,
            'status' => $staff->status,
            'is_protected_super_admin' => $isProtected,
            'permissions_override' => is_array($override) ? $override : null,
            'effective_permissions' => $effective,
            'permissions_count' => count($effective),
            'has_custom_permissions' => ! $isProtected && is_array($override),
            'last_activity_at' => $lastActivityAt,
            'created_at' => $staff->created_at?->toIso8601String(),
            'deactivated_at' => $staff->deactivated_at?->toIso8601String(),
        ];
    }
}
