<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RejectSuspendedAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user === null) {
            return $next($request);
        }

        $status = $user->getAttribute('account_status');
        $accountStatus = is_string($status) && $status !== '' ? $status : 'active';

        if ($accountStatus === 'suspended') {
            return response()->json([
                'message' => 'Akaun digantung.',
            ], 403);
        }

        return $next($request);
    }
}
