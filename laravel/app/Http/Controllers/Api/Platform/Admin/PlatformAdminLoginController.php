<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class PlatformAdminLoginController extends Controller // pragma: allowlist secret
{
    public function __invoke(
        Request $request,
        PlatformAuthorizer $authorizer,
        PlatformStaffTokenService $tokenService,
        PlatformAuditRecorder $audit,
    ): JsonResponse {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'string', 'max:255'],
        ]);

        $user = User::findByEmail($validated['email']);

        if ($user === null) {
            Log::warning('platform_auth.login_failed', [
                'reason' => 'unknown_user',
                'email_sha256' => hash('sha256', strtolower(trim((string) $validated['email']))),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        if (! Hash::check($validated['password'], $user->password)) {
            $this->safeRecordLoginFailed($audit, $user, 'invalid_credentials', $request);

            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        if ($user->email_verified_at === null) {
            $this->safeRecordLoginFailed($audit, $user, 'email_unverified', $request);

            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';
        if ($accountStatus !== 'active') {
            $this->safeRecordLoginFailed($audit, $user, 'account_not_active', $request);

            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $staff = $authorizer->activeStaffForUser($user);
        if ($staff === null) {
            $this->safeRecordLoginFailed($audit, $user, 'not_active_staff', $request);

            throw ValidationException::withMessages([
                'email' => ['Kelayakan tidak sah.'],
            ]);
        }

        $role = $authorizer->roleForUser($user);
        $deviceName = isset($validated['device_name']) && trim((string) $validated['device_name']) !== ''
            ? trim((string) $validated['device_name'])
            : 'admin-api';
        $expiresAt = $tokenService->tokenExpiresAt();
        $token = $user->createToken($tokenService->tokenName($deviceName), ['*'], $expiresAt)->plainTextToken;

        try {
            $audit->recordStaffLoginSucceeded(
                $user,
                $staff,
                $deviceName,
                $expiresAt?->toIso8601String(),
                $request,
            );
        } catch (Throwable) {
            // Audit failure must not break an already authenticated session issuance.
        }

        return response()->json([
            'token' => $token,
            'expires_at' => $expiresAt?->toIso8601String(),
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

    private function safeRecordLoginFailed(
        PlatformAuditRecorder $audit,
        User $user,
        string $reason,
        Request $request,
    ): void {
        try {
            $audit->recordStaffLoginFailed($user, $reason, $request);
        } catch (Throwable) {
            // Preserve generic 422 response if audit write fails.
        }
    }
}