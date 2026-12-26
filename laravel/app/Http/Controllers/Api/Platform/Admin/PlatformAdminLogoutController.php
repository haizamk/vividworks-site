<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformStaff;
use App\Services\Platform\PlatformAuditRecorder;
use App\Services\Platform\PlatformStaffTokenService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Throwable;

class PlatformAdminLogoutController extends Controller // pragma: allowlist secret
{
    public function __invoke(
        Request $request,
        PlatformAuditRecorder $audit,
        PlatformStaffTokenService $tokenService,
    ): JsonResponse {
        $user = $request->user();
        $staff = $request->attributes->get('platform_staff');
        $token = $user?->currentAccessToken();
        $deviceName = $token instanceof PersonalAccessToken
            ? $tokenService->deviceNameFromToken($token)
            : null;

        if ($token !== null) {
            $token->delete();
        }

        if ($user !== null) {
            try {
                $audit->recordStaffLogout(
                    $user,
                    $staff instanceof PlatformStaff ? $staff : null,
                    $deviceName,
                    $request,
                );
            } catch (Throwable) {
                // Keep logout idempotent if audit recording fails.
            }
        }

        return response()->json(['message' => 'Log keluar platform berjaya.']);
    }
}