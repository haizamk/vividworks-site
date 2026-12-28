<?php
// pragma: allowlist secret

namespace App\Services\AiRouting;

use App\Models\AiRouting\AiGenerationAttempt;
use App\Models\AiRouting\AiJob;
use App\Models\AiRouting\GeneratedImage;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

final class AiCallbackProcessor
{
    public function __construct(
        private AiQuotaLedgerService $quotaService,
        private SiteSpecSecurityValidator $siteSpecValidator,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     * @return array{ok: bool, status: string, job_id?: string, error_code?: string}
     */
    public function handle(array $payload): array
    {
        $jobId = (string) ($payload['job_id'] ?? '');
        if ($jobId === '') {
            return ['ok' => false, 'status' => 'missing_job_id'];
        }

        return DB::transaction(function () use ($jobId, $payload): array {
            $job = AiJob::query()->whereKey($jobId)->lockForUpdate()->first();
            if ($job === null) {
                return ['ok' => false, 'status' => 'job_not_found', 'job_id' => $jobId];
            }

            // Idempotent callback handling: ignore duplicate callbacks for terminal jobs.
            if (in_array($job->status, ['succeeded', 'failed', 'timed_out'], true)) {
                return ['ok' => true, 'status' => 'already_processed', 'job_id' => $job->id];
            }

            $attempts = is_array($payload['attempts'] ?? null) ? $payload['attempts'] : [];
            $usedFallback = false;
            $totalCost = 0.0;

            foreach ($attempts as $idx => $attempt) {
                if (! is_array($attempt)) {
                    continue;
                }
                $attemptNo = (int) ($attempt['attempt_no'] ?? ($idx + 1));
                $isFallback = (bool) ($attempt['is_fallback'] ?? false);
                $costUsd = isset($attempt['cost_usd']) && is_numeric($attempt['cost_usd'])
                    ? (float) $attempt['cost_usd']
                    : null;

                if ($isFallback) {
                    $usedFallback = true;
                }
                if ($costUsd !== null) {
                    $totalCost += $costUsd;
                }

                AiGenerationAttempt::query()->firstOrCreate(
                    [
                        'job_id' => $job->id,
                        'attempt_no' => $attemptNo,
                    ],
                    [
                        'is_fallback' => $isFallback,
                        'fallback_reason' => isset($attempt['fallback_reason']) ? (string) $attempt['fallback_reason'] : null,
                        'model_requested' => (string) ($attempt['model_requested'] ?? ''),
                        'model_served' => isset($attempt['model_served']) ? (string) $attempt['model_served'] : null,
                        'provider_name' => isset($attempt['provider_name']) ? (string) $attempt['provider_name'] : null,
                        'openrouter_gen_id' => isset($attempt['openrouter_gen_id']) ? (string) $attempt['openrouter_gen_id'] : null,
                        'http_status' => isset($attempt['http_status']) && is_numeric($attempt['http_status']) ? (int) $attempt['http_status'] : null,
                        'tokens_in' => isset($attempt['tokens_in']) && is_numeric($attempt['tokens_in']) ? (int) $attempt['tokens_in'] : 0,
                        'tokens_out' => isset($attempt['tokens_out']) && is_numeric($attempt['tokens_out']) ? (int) $attempt['tokens_out'] : 0,
                        'cost_usd' => $costUsd,
                        'latency_ms' => isset($attempt['latency_ms']) && is_numeric($attempt['latency_ms']) ? (int) $attempt['latency_ms'] : null,
                        'error_code' => isset($attempt['error_code']) ? (string) $attempt['error_code'] : null,
                        'error_detail' => isset($attempt['error_detail']) ? (string) $attempt['error_detail'] : null,
                    ],
                );
            }

            $callbackStatus = strtolower((string) ($payload['status'] ?? 'failed'));

            if ($callbackStatus === 'succeeded' && in_array($job->capability, ['website_create', 'website_edit'], true)) {
                $siteSpec = $payload['sitespec'] ?? null;
                if (is_array($siteSpec)) {
                    $validation = $this->siteSpecValidator->validate($siteSpec);
                    if (! $validation['valid']) {
                        $job->update([
                            'status' => 'failed',
                            'used_fallback' => $usedFallback,
                            'total_cost_usd' => $totalCost,
                            'error_code' => 'spec_invalid',
                            'error_message' => $validation['reason'] ?? 'SiteSpec gagal pengesahan keselamatan.',
                            'completed_at' => CarbonImmutable::now('UTC'),
                        ]);
                        $this->quotaService->releaseJob($job);

                        return [
                            'ok' => true,
                            'status' => 'failed',
                            'job_id' => $job->id,
                            'error_code' => 'spec_invalid',
                        ];
                    }
                }
            }

            if ($callbackStatus === 'succeeded') {
                if ($job->capability === 'image') {
                    $img = null;
                    if (is_array($payload['image'] ?? null)) {
                        $img = $payload['image'];
                    } elseif (! empty($payload['storage_key']) && ! empty($payload['public_url'])) {
                        $img = $payload;
                    }

                    if ($img !== null) {
                        GeneratedImage::query()->firstOrCreate(
                            [
                                'job_id' => $job->id,
                                'asset_id' => (string) ($img['asset_id'] ?? 'image-1'),
                            ],
                            [
                                'user_id' => $job->user_id,
                                'website_id' => $job->website_id,
                                'storage_key' => (string) ($img['storage_key'] ?? ''),
                                'public_url' => (string) ($img['public_url'] ?? ''),
                                'prompt_en' => (string) ($img['prompt_en'] ?? ''),
                                'alt_text' => isset($img['alt_text']) ? (string) $img['alt_text'] : null,
                                'aspect_ratio' => (string) ($img['aspect_ratio'] ?? '16:9'),
                                'mime_type' => (string) ($img['mime_type'] ?? 'image/png'),
                                'size_bytes' => (int) ($img['size_bytes'] ?? 0),
                            ],
                        );
                    }
                }

                $finalModel = isset($payload['final_model_used'])
                    ? (string) $payload['final_model_used']
                    : null;

                $job->update([
                    'status' => 'succeeded',
                    'final_model_used' => $finalModel,
                    'used_fallback' => $usedFallback,
                    'total_cost_usd' => $totalCost,
                    'completed_at' => CarbonImmutable::now('UTC'),
                ]);
                $this->quotaService->commitJob($job);

                return ['ok' => true, 'status' => 'succeeded', 'job_id' => $job->id];
            }

            $errorCode = isset($payload['error_code']) ? (string) $payload['error_code'] : 'generation_failed';
            $errorMessage = isset($payload['error_message']) ? (string) $payload['error_message'] : 'Penjanaan AI gagal.';

            $job->update([
                'status' => 'failed',
                'used_fallback' => $usedFallback,
                'total_cost_usd' => $totalCost,
                'error_code' => $errorCode,
                'error_message' => $errorMessage,
                'completed_at' => CarbonImmutable::now('UTC'),
            ]);
            $this->quotaService->releaseJob($job);

            return [
                'ok' => true,
                'status' => 'failed',
                'job_id' => $job->id,
                'error_code' => $errorCode,
            ];
        });
    }
}
