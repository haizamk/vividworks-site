<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

use App\Models\AiRouting\AiJob;
use App\Models\AiRouting\AiRoutingConfig;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Http;
use Throwable;

final class AiJobOrchestrator
{
    public function __construct(
        private AiQuotaLedgerService $quotaService,
        private VividAiHmacSigner $signer,
    ) {}

    /**
     * @param  array<string, mixed>  $payloadData
     * @return array{ok: bool, http_status: int, job?: AiJob, reused?: bool, error_code?: string, message?: string}
     */
    public function dispatch(
        User $user,
        string $capability,
        string $idempotencyKey,
        array $payloadData,
        ?string $websiteId = null,
        ?CarbonImmutable $now = null,
    ): array {
        ['plan' => $plan] = $this->quotaService->resolveActivePlanAndSubscription($user);

        $config = AiRoutingConfig::query()
            ->where('plan_id', $plan->id)
            ->where('capability', $capability)
            ->first();

        if ($config === null || ! $config->is_enabled) {
            return [
                'ok' => false,
                'http_status' => 503,
                'error_code' => 'routing_disabled',
                'message' => "Konfigurasi AI routing bagi {$plan->code}/{$capability} sedang dinyahaktifkan.",
            ];
        }

        $snapshot = $config->toSnapshot();

        ['job' => $job, 'reused' => $reused] = $this->quotaService->reserveForJob(
            $user,
            $capability,
            $idempotencyKey,
            $snapshot,
            $websiteId,
            $now,
        );

        if ($reused) {
            return [
                'ok' => true,
                'http_status' => 200,
                'job' => $job,
                'reused' => true,
            ];
        }

        $webhookUrl = $capability === 'image'
            ? (string) config('ai-routing.image_webhook_url', '')
            : (string) config('ai-routing.website_webhook_url', '');

        if ($webhookUrl === '') {
            $job->update([
                'status' => 'failed',
                'error_code' => 'webhook_not_configured',
                'error_message' => 'URL webhook n8n tidak dikonfigurasi.',
                'completed_at' => CarbonImmutable::now('UTC'),
            ]);
            $this->quotaService->releaseJob($job);

            return [
                'ok' => false,
                'http_status' => 503,
                'job' => $job->fresh(),
                'error_code' => 'webhook_not_configured',
                'message' => 'URL webhook n8n belum dikonfigurasi.',
            ];
        }

        $body = array_merge($payloadData, [
            'job_id' => $job->id,
            'request_id' => $idempotencyKey,
            'user_id' => (string) $user->getKey(),
            'plan_code' => $plan->code,
            'capability' => $capability,
            'routing_snapshot' => $snapshot,
        ]);

        $rawJson = (string) json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
        $headers = $this->signer->signedHeaders($rawJson);
        $timeout = max(5, (int) config('ai-routing.webhook_timeout_seconds', 30));

        try {
            $response = Http::timeout($timeout)
                ->withHeaders($headers)
                ->withBody($rawJson, 'application/json')
                ->post($webhookUrl);

            if (! $response->successful()) {
                $job->update([
                    'status' => 'failed',
                    'error_code' => 'webhook_rejected_'.$response->status(),
                    'error_message' => 'n8n menolak permintaan webhook (HTTP '.$response->status().').',
                    'completed_at' => CarbonImmutable::now('UTC'),
                ]);
                $this->quotaService->releaseJob($job);

                return [
                    'ok' => false,
                    'http_status' => 502,
                    'job' => $job->fresh(),
                    'error_code' => 'webhook_rejected_'.$response->status(),
                    'message' => 'Penjanaan tidak dapat dimulakan pada pelayan AI.',
                ];
            }
        } catch (Throwable $exception) {
            report($exception);
            $job->update([
                'status' => 'failed',
                'error_code' => 'webhook_unreachable',
                'error_message' => $exception->getMessage(),
                'completed_at' => CarbonImmutable::now('UTC'),
            ]);
            $this->quotaService->releaseJob($job);

            return [
                'ok' => false,
                'http_status' => 502,
                'job' => $job->fresh(),
                'error_code' => 'webhook_unreachable',
                'message' => 'Pelayan AI tidak dapat dihubungi buat masa ini.',
            ];
        }

        $job->update(['status' => 'processing']);

        return [
            'ok' => true,
            'http_status' => 202,
            'job' => $job->fresh(),
            'reused' => false,
        ];
    }
}
