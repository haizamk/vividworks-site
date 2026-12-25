<?php
// pragma: allowlist secret

namespace App\Http\Controllers\Api\Platform\Admin; // pragma: allowlist secret

use App\Http\Controllers\Controller;
use App\Models\PlatformStaff;
use App\Services\Platform\PlatformAuthorizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlatformAdminMeController extends Controller // pragma: allowlist secret
{
    public function __invoke(Request $request, PlatformAuthorizer $authorizer): JsonResponse
    {
        $user = $request->user();
        /** @var PlatformStaff $staff */
        $staff = $request->attributes->get('platform_staff');

        $permissions = $authorizer->effectivePermissionValuesForStaff($staff, $user);

        return response()->json([
            'user' => [
                'id' => $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'email_verified' => $user->email_verified_at !== null,
                'account_status' => $user->getAttribute('account_status') ?? 'active',
            ],
            'staff' => [
                'id' => $staff->getKey(),
                'platform_role' => $staff->platform_role,
                'status' => $staff->status,
                'is_protected_super_admin' => $authorizer->isProtectedSuperAdmin($staff, $user),
            ],
            'permissions' => $permissions,
        ]);
    }
}