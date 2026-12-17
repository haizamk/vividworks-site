<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PlatformAdminLoginController extends Controller // pragma: allowlist secret
{
    public function __invoke(
        Request $request,
        PlatformAuthorizer $authorizer,
        PlatformStaffTokenService $tokenService,
    ): JsonResponse {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'string', 'max:255'],
        ]);

        $user = User::findByEmail($validated['email']);

        if ($user === null || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        if ($user->email_verified_at === null) {
            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';
        if ($accountStatus !== 'active') {
            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $staff = $authorizer->activeStaffForUser($user);
        if ($staff === null) {
            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $role = $authorizer->roleForUser($user);
        $token = $user->createToken($tokenService->tokenName($validated['device_name'] ?? null))->plainTextToken;

        return response()->json([
            'token' => $token,
            'platform_role' => $role?->value,
            'staff' => [
                'id' => $staff->getKey(),
                'user_id' => $user->getKey(),
                'email' => $user->email,
                'platform_role' => $staff->platform_role,
                'status' => $staff->status,
            ],
        ]);
    }
}