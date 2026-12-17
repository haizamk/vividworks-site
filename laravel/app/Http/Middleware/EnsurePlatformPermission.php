<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use App\Services\Platform\PlatformAuthorizer;
use App\Support\Platform\PlatformPermission;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformPermission
{
    public function __construct(
        private PlatformAuthorizer $authorizer,
    ) {}

    public function handle(Request $request, Closure $next, string $permission): Response
    {
        $resolved = PlatformPermission::tryFromName($permission);
        if ($resolved === null) {
            abort($this->authorizer->forbiddenResponse());
        }

        $user = $request->user();
        if ($user === null) {
            abort($this->authorizer->forbiddenResponse());
        }

        $this->authorizer->authorize($user, $resolved);

        return $next($request);
    }
}