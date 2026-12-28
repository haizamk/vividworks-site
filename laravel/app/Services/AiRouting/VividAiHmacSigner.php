<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

final class VividAiHmacSigner
{
    public const HEADER_TIMESTAMP = 'x-vividai-timestamp';

    public const HEADER_SIGNATURE = 'x-vividai-signature';

    public function sign(string $rawBody, int $timestamp, ?string $secret = null): string
    {
        $resolvedSecret = $secret ?? (string) config('ai-routing.hmac_secret', '');
        $signingString = "{$timestamp}.{$rawBody}";

        return 'sha256='.hash_hmac('sha256', $signingString, $resolvedSecret);
    }

    /**
     * @return array<string, string>
     */
    public function signedHeaders(string $rawBody, ?int $timestamp = null, ?string $secret = null): array
    {
        $ts = $timestamp ?? time();

        return [
            'Content-Type' => 'application/json',
            self::HEADER_TIMESTAMP => (string) $ts,
            self::HEADER_SIGNATURE => $this->sign($rawBody, $ts, $secret),
        ];
    }

    /**
     * @return array{ok: bool, error_code?: string, message?: string}
     */
    public function verify(
        string $rawBody,
        ?string $timestampHeader,
        ?string $signatureHeader,
        ?int $now = null,
        ?string $secret = null,
    ): array {
        $resolvedSecret = $secret ?? (string) config('ai-routing.hmac_secret', '');
        if ($resolvedSecret === '') {
            return [
                'ok' => false,
                'error_code' => 'hmac_secret_missing',
                'message' => 'HMAC secret tidak dikonfigurasi.',
            ];
        }

        if ($timestampHeader === null || ! preg_match('/^\d{10,13}$/', trim($timestampHeader))) {
            return [
                'ok' => false,
                'error_code' => 'invalid_timestamp',
                'message' => 'Header x-vividai-timestamp tidak sah.',
            ];
        }

        if ($signatureHeader === null || ! str_starts_with(trim($signatureHeader), 'sha256=')) {
            return [
                'ok' => false,
                'error_code' => 'invalid_signature',
                'message' => 'Header x-vividai-signature tidak sah.',
            ];
        }

        $timestamp = (int) trim($timestampHeader);
        $current = $now ?? time();
        $maxSkew = (int) config('ai-routing.hmac_max_skew_seconds', 300);

        if (abs($current - $timestamp) > $maxSkew) {
            return [
                'ok' => false,
                'error_code' => 'signature_expired',
                'message' => 'Tandatangan HMAC telah tamat tempoh (melebihi had anti-replay).',
            ];
        }

        $expected = $this->sign($rawBody, $timestamp, $resolvedSecret);
        $provided = strtolower(trim($signatureHeader));

        if (! hash_equals($expected, $provided)) {
            return [
                'ok' => false,
                'error_code' => 'invalid_signature',
                'message' => 'Tandatangan HMAC tidak sepadan.',
            ];
        }

        return ['ok' => true];
    }
}
