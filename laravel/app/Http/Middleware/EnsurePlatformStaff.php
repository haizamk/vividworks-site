<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use App\Services\Platform\PlatformAuthorizer;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformStaff
{
    public function __construct(
        private PlatformAuthorizer $authorizer,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null) {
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