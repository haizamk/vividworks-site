<?php

namespace App\Support\SiteSpec;

use App\Models\Generation;
use App\Models\GenerationAttempt;
use App\Models\GenerationContext;
use App\Models\GenerationOutbox;

/**
 * Resolves active_templates for SiteSpec semantic validation (sync apply, callback, render).
 *
 * Invoke payloads send Surface-2 catalogue on the outbox; GenerationContext stores Surface-3.
 * Validation must use the same list that accepted the SiteSpec at sync time when available.
 */
final class GenerationSemanticTemplateScope
{
    /**
     * @param  list<string>|null  $invokeActiveTemplates  Surface-2 list from the current invoke, when already loaded.
     * @return list<string>|null
     */
    public static function activeTemplatesForValidation(
        Generation $generation,
        ?GenerationContext $stored,
        ?array $invokeActiveTemplates = null,
    ): ?array {
        if (is_array($invokeActiveTemplates) && $invokeActiveTemplates !== []) {
            return $invokeActiveTemplates;
        }

        $fromOutbox = self::activeTemplatesFromInvokeOutbox($generation);
        if ($fromOutbox !== null) {
            return $fromOutbox;
        }

        return is_array($stored?->active_templates) ? $stored->active_templates : null;
    }

    /**
     * @return list<string>|null
     */
    private static function activeTemplatesFromInvokeOutbox(Generation $generation): ?array
    {
        $attemptIds = [];
        if (is_string($generation->current_attempt_id) && $generation->current_attempt_id !== '') {
            $attemptIds[] = $generation->current_attempt_id;
        }

        $remaining = GenerationAttempt::query()
            ->where('generation_id', $generation->id)
            ->orderByDesc('attempt_number')
            ->pluck('id')
            ->all();

        foreach ($remaining as $attemptId) {
            if (! in_array($attemptId, $attemptIds, true)) {
                $attemptIds[] = $attemptId;
            }
        }

        foreach ($attemptIds as $attemptId) {
            $outbox = GenerationOutbox::query()->where('attempt_id', $attemptId)->first();
            if ($outbox === null || ! is_array($outbox->body)) {
                continue;
            }

            $candidate = $outbox->body['active_templates'] ?? null;
            if (is_array($candidate) && $candidate !== []) {
                /** @var list<string> $candidate */
                return array_values($candidate);
            }
        }

        return null;
    }
}