<?php
// pragma: allowlist secret

namespace App\Http\Middleware;

use App\Services\AiRouting\VividAiHmacSigner;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class VerifyVividAiHmacSignature
{
    public function __construct(
        private VividAiHmacSigner $signer,
    ) {}

    public function handle(Request $request, Closure $next): Response
    {
        $rawBody = (string) $request->getContent();
        $timestamp = $request->header(VividAiHmacSigner::HEADER_TIMESTAMP);
        $signature = $request->header(VividAiHmacSigner::HEADER_SIGNATURE);

        $result = $this->signer->verify($rawBody, $timestamp, $signature);
        if (! $result['ok']) {
            return response()->json([
                'ok' => false,
                'error_code' => $result['error_code'] ?? 'invalid_signature',
                'message' => $result['message'] ?? 'Pengesahan HMAC gagal.',
            ], 401);
        }

        return $next($request);
    }
}
