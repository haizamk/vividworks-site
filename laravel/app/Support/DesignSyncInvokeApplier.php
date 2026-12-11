<?php

namespace App\Support;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use App\Models\GenerationContext;
use App\Models\GenerationOutbox;
use App\Support\DesignAgent\DesignAgentSyncSemanticGate;
use App\Support\DesignAgent\DesignAgentSyncSuccess;
use App\Support\DesignAgent\InvokeClassification;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Persists a validated synchronous Design Agent success for the current attempt.
 */
class DesignSyncInvokeApplier
{
    public function apply(
        Generation $generation,
        GenerationAttempt $attempt,
        GenerationOutbox $outbox,
        DesignAgentSyncSuccess $success,
        string $payloadHash,
    ): ?DesignCallbackResult {
        if (
            $success->projectId !== $generation->project_id
            || $success->requestId !== $generation->request_id
        ) {
            return null;
        }

        $outboxPackage = is_array($outbox->body) ? ($outbox->body['package'] ?? null) : null;
        if (is_string($outboxPackage) && $outboxPackage !== $success->package) {
            return null;
        }

        $invokeActiveTemplates = null;
        if (is_array($outbox->body)) {
            $candidate = $outbox->body['active_templates'] ?? null;
            if (is_array($candidate)) {
                $invokeActiveTemplates = $candidate;
            }
        }

        $semantic = DesignAgentSyncSemanticGate::errors(
            $generation,
            $success->sitespec,
            $success->mediaAllowlist,
            $invokeActiveTemplates,
        );
        if ($semantic !== []) {
            DesignAudit::record('sync_invoke_rejected_semantic', [
                'project_id' => $generation->project_id,
                'request_id' => $generation->request_id,
                'errors' => array_keys($semantic),
            ], $generation->id, $attempt->id);

            return null;
        }

        return DB::transaction(function () use ($generation, $attempt, $outbox, $success, $payloadHash): ?DesignCallbackResult {
            [$generation, $attempt, $outbox] = $this->lock($generation, $attempt);

            if ($attempt->isTerminal()) {
                if ($attempt->status === 'completed' && is_string($attempt->callback_payload_hash) && hash_equals($attempt->callback_payload_hash, $payloadHash)) {
                    return $this->syncCompletedResponse($generation, $attempt);
                }

                return null;
            }

            if ($attempt->status !== 'pending_invoke') {
                return null;
            }

            $now = CarbonImmutable::now('UTC');

            $attempt->status = 'completed';
            $attempt->job_id = null;
            $attempt->http_status = 200;
            $attempt->accepted_at = $now;
            $attempt->completed_at = $now;
            $attempt->callback_payload_hash = $payloadHash;
            $attempt->error_code = null;
            $attempt->error_message = null;
            $attempt->error_details = null;
            $attempt->retryable = null;
            $attempt->save();

            $generation->status = 'completed';
            $generation->sitespec = $success->sitespec;
            $generation->revision_metadata = $success->revisionMetadata;
            $generation->usage = $this->extractUsage($success->revisionMetadata);
            $generation->accepted_at = $now;
            $generation->completed_at = $now;
            $generation->save();

            GenerationContext::query()
                ->where('generation_id', $generation->id)
                ->update(['media_allowlist' => $success->mediaAllowlist]);

            $outbox->state = 'dead';
            $outbox->delivery_classification = InvokeClassification::SYNC_COMPLETED;
            $outbox->http_status = 200;
            $outbox->dead_at = $now;
            $outbox->save();

            DesignAudit::record('sync_invoke_completed', [
                'project_id' => $generation->project_id,
                'request_id' => $generation->request_id,
            ], $generation->id, $attempt->id, $outbox->id);

            return $this->syncCompletedResponse($generation, $attempt);
        });
    }

    /**
     * @return array{0: Generation, 1: GenerationAttempt, 2: GenerationOutbox}
     */
    private function lock(Generation $generation, GenerationAttempt $attempt): array
    {
        $generation = Generation::query()->whereKey($generation->id)->lockForUpdate()->firstOrFail();
        $attempt = GenerationAttempt::query()->whereKey($attempt->id)->lockForUpdate()->firstOrFail();
        $outbox = GenerationOutbox::query()->where('attempt_id', $attempt->id)->lockForUpdate()->firstOrFail();

        return [$generation, $attempt, $outbox];
    }

    private function syncCompletedResponse(Generation $generation, GenerationAttempt $attempt): DesignCallbackResult
    {
        return new DesignCallbackResult(200, [
            'received' => true,
            'applied' => true,
            'delivery_classification' => InvokeClassification::SYNC_COMPLETED,
            'generation_id' => $generation->id,
            'project_id' => $generation->project_id,
            'request_id' => $generation->request_id,
            'attempt_id' => $attempt->id,
            'status' => $generation->status,
        ]);
    }

    /**
     * @return array<string, mixed>|null
     */
    private function extractUsage(\stdClass $revisionMetadata): ?array
    {
        $usage = $revisionMetadata->usage ?? null;
        if ($usage instanceof \stdClass) {
            return json_decode(json_encode($usage, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        }

        if (is_array($usage)) {
            return $usage;
        }

        return null;
    }
}