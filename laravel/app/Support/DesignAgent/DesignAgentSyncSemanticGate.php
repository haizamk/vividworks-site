<?php

namespace App\Support\DesignAgent;

use App\Models\Generation;
use App\Models\GenerationContext;
use App\Support\SiteSpec\GenerationSemanticTemplateScope;
use App\Support\SiteSpec\SiteSpecRequestContext;
use App\Support\SiteSpec\SiteSpecSemanticValidator;
use stdClass;

/**
 * Semantic SiteSpec checks for a synchronous invoke on a known generation row.
 */
final class DesignAgentSyncSemanticGate
{
    /**
     * @return array<string, string>
     */
    /**
     * @param  list<string>|null  $invokeActiveTemplates  Surface-2 list sent to W1 on this invoke (outbox body). When set, semantic checks must match what the agent was allowed to choose from, not only the narrower Surface-3 row persisted on {@see GenerationContext}.
     */
    public static function errors(
        Generation $generation,
        stdClass $sitespec,
        array $mediaAllowlist,
        ?array $invokeActiveTemplates = null,
    ): array {
        $stored = GenerationContext::query()
            ->where('generation_id', $generation->id)
            ->where('project_id', $generation->project_id)
            ->where('request_id', $generation->request_id)
            ->first();

        if ($stored === null) {
            return [
                'context' => 'No generation context is stored for this generation.',
            ];
        }

        $activeTemplates = GenerationSemanticTemplateScope::activeTemplatesForValidation(
            $generation,
            $stored,
            $invokeActiveTemplates,
        );

        $result = (new SiteSpecSemanticValidator)->validate(
            $sitespec,
            new SiteSpecRequestContext(
                $stored->page_count,
                $activeTemplates,
                $mediaAllowlist,
            ),
        );

        $errors = [];
        foreach ($result->violations as $violation) {
            $errors[$violation->path] = $violation->message;
        }

        return $errors;
    }
}