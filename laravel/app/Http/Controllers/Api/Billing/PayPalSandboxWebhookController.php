<?php

namespace App\Http\Controllers\Api\Billing;

use App\Http\Controllers\Controller;
use App\Services\Billing\PayPal\PayPalSandboxProvider;
use App\Services\Billing\PayPal\PayPalWebhookProcessor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PayPalSandboxWebhookController extends Controller
{
    public function __invoke(
        Request $request,
        PayPalWebhookProcessor $processor,
        PayPalSandboxProvider $provider,
    ): JsonResponse {
        $body = $request->json()->all();
        if (! is_array($body)) {
            return response()->json(['message' => 'Invalid payload.'], 400);
        }

        $headers = $this->normalizePayPalHeaders($request);

        if (! $processor->handle($provider, $headers, $body)) {
            return response()->json(['message' => 'Webhook rejected.'], 400);
        }

        return response()->json(['status' => 'ok']);
    }

    /**
     * @return array<string, string>
     */
    private function normalizePayPalHeaders(Request $request): array
    {
        $out = [];
        foreach ($request->headers->all() as $name => $values) {
            $key = strtolower((string) $name);
            $value = is_array($values) ? ($values[0] ?? '') : (string) $values;
            if (str_starts_with($key, 'paypal-') && is_string($value)) {
                $out[$key] = $value;
            }
        }

        return $out;
    }
}