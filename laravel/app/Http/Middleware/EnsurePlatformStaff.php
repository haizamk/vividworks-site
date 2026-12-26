<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use App\Services\Platform\PlatformAuthorizer;
use App\Services\Platform\PlatformStaffTokenService;
use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\TransientToken;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformStaff
{
    public function __construct(
        private PlatformAuthorizer $authorizer,
        private PlatformStaffTokenService $tokenService,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null) {
            abort($this->authorizer->forbiddenResponse());
        }

        $token = $user->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            if ($token instanceof \Mockery\MockInterface && app()->environment('testing')) {
                // Allow Sanctum::actingAs() Mockery test tokens in PHPUnit only.
            } elseif (! $this->tokenService->isPlatformAdminToken($token)) {
                abort($this->authorizer->forbiddenResponse());
            }
        } elseif (! app()->environment('testing') || ($token !== null && ! ($token instanceof TransientToken))) {
            abort($this->authorizer->forbiddenResponse());
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';
        if ($accountStatus === 'suspended') {
            abort($this->authorizer->forbiddenResponse());
        }

        $staff = $this->authorizer->activeStaffForUser($user);
        if ($staff === null) {
            abort($this->authorizer->forbiddenResponse());
        }

        $request->attributes->set('platform_staff', $staff);

        return $next($request);
    }
}