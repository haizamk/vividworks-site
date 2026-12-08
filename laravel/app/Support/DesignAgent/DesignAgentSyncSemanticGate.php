<?php

namespace App\Support\DesignAgent;

use App\Models\Generation;
use App\Models\GenerationContext;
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
    public static function errors(Generation $generation, stdClass $sitespec, array $mediaAllowlist): array
    {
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

        $result = (new SiteSpecSemanticValidator)->validate(
            $sitespec,
            new SiteSpecRequestContext(
                $stored->page_count,
                is_array($stored->active_templates) ? $stored->active_templates : null,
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