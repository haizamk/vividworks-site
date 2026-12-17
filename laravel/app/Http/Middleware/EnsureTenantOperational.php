<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use App\Support\Identity\PersonalTenantResolver;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantOperational
{
    public function __construct(
        private PersonalTenantResolver $tenantResolver,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        if ($request->is('api/onboarding')) {
            return $next($request);
        }

        $user = $request->user();
        if ($user === null) {
            return $next($request);
        }

        $tenant = $this->tenantResolver->workspaceTenantForUser($user);
        if ($tenant === null) {
            return $next($request);
        }

        if ($tenant->status === 'active') {
            return $next($request);
        }

        $message = match ($tenant->status) {
            'closed' => 'Workspace ditutup.',
            default => 'Workspace digantung.',
        };

        return response()->json(['message' => $message], 403);
    }
}