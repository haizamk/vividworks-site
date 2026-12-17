<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformAdminEnabled // pragma: allowlist secret
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! config('platform.admin.enabled')) { // pragma: allowlist secret
            return response()->json([
                'message' => 'Platform admin tidak tersedia.', // pragma: allowlist secret
            ], 503);
        }

        return $next($request);
    }
}