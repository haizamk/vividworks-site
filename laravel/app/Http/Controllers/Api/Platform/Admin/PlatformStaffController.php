<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformStaff;
use App\Models\User;
use App\Services\Platform\PlatformStaffService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class PlatformStaffController extends Controller
{
    public function index(Request $request, PlatformStaffService $service): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $service->paginateStaff($perPage);

        return response()->json([
            'data' => $paginator->getCollection()->map(fn (PlatformStaff $staff) => $this->staffPayload($staff))->values(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function store(Request $request, PlatformStaffService $service): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['sometimes', 'uuid'],
            'email' => ['sometimes', 'string', 'email'],
            'name' => ['sometimes', 'string', 'max:120'],
            'password' => ['sometimes', 'string', 'min:8', 'max:128'],
            'platform_role' => ['required', 'string', 'in:SUPER_ADMIN,ADMIN,BILLING_ADMIN,SUPPORT'], // pragma: allowlist secret
        ]);

        // Allow SUPER_ADMIN to register a brand-new admin directly without customer signup
        if (!empty($validated['email']) && empty($validated['user_id'])) {
            $normalizedEmail = User::normalizeEmail($validated['email']);
            $existingUser = User::findByEmail($normalizedEmail);
            if ($existingUser === null && !empty($validated['password'])) {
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

        return response()->json(['data' => $this->staffPayload($staff)], 201);
    }

    public function update(Request $request, string $staffId, PlatformStaffService $service): JsonResponse
    {
        $staff = $this->resolveStaff($staffId);

        $allowed = ['platform_role', 'status'];
        $unknown = array_diff(array_keys($request->all()), $allowed);
        if ($unknown !== []) {
            return response()->json(['message' => 'Unknown fields not permitted.'], 422);
        }

        $validated = $request->validate([
            'platform_role' => ['sometimes', 'string', 'in:SUPER_ADMIN,ADMIN,BILLING_ADMIN,SUPPORT'], // pragma: allowlist secret
            'status' => ['sometimes', 'string', 'in:active'],
        ]);

        $staff = $service->updateStaff($request->user(), $staff, $validated);

        return response()->json(['data' => $this->staffPayload($staff)]);
    }

    public function deactivate(Request $request, string $staffId, PlatformStaffService $service): JsonResponse
    {
        $staff = $service->deactivateStaff($request->user(), $this->resolveStaff($staffId));

        return response()->json(['data' => $this->staffPayload($staff)]);
    }

    public function reactivate(Request $request, string $staffId, PlatformStaffService $service): JsonResponse
    {
        $staff = $service->reactivateStaff($request->user(), $this->resolveStaff($staffId));

        return response()->json(['data' => $this->staffPayload($staff)]);
    }

    private function resolveStaff(string $staffId): PlatformStaff
    {
        $staff = PlatformStaff::query()->with('user:id,email')->whereKey($staffId)->first();
        if ($staff === null) {
            abort(response()->json(['message' => 'Tidak dijumpai.'], 404));
        }

        return $staff;
    }

    /**
     * @return array<string, mixed>
     */
    private function staffPayload(PlatformStaff $staff): array
    {
        $staff->loadMissing('user:id,email');

        return [
            'id' => $staff->getKey(),
            'user_id' => $staff->user_id,
            'email' => $staff->user?->email,
            'platform_role' => $staff->platform_role,
            'status' => $staff->status,
            'created_at' => $staff->created_at?->toIso8601String(),
            'deactivated_at' => $staff->deactivated_at?->toIso8601String(),
        ];
    }
}