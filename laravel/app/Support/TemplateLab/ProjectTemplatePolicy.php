<?php

namespace App\Support\TemplateLab;

use App\Models\Project;
use App\Support\SiteSpec\ActiveTemplateCatalogue;

final class ProjectTemplatePolicy
{
    /**
     * @return array<string, string>
     */
    public function validateProjectCreateTemplate(?string $selectedTemplateId): array
    {
        if ($selectedTemplateId === null || trim($selectedTemplateId) === '') {
            return ['selected_template_id' => 'selected_template_id is required.'];
        }

        if (! ActiveTemplateCatalogue::isSelectable($selectedTemplateId)) {
            return ['selected_template_id' => 'selected_template_id must be one of the official active templates.'];
        }

        return [];
    }

    /**
     * @param  array<string, mixed>|null  $templateInspiration
     * @return array{errors: array<string, string>, surface3: list<string>}|array{errors: array<string, string>}
     */
    public function validateDesignGeneration(
        Project $project,
        TemplateProductTier $tier,
        string $designMode,
        ?array $templateInspiration,
        ?string $requestTemplateId,
    ): array {
        $main = $project->selected_template_id;
        if ($main === null || ! ActiveTemplateCatalogue::isRenderable($main)) {
            return ['errors' => [
                'project' => 'Project main template is missing or invalid.',
            ]];
        }

        $inspirationId = is_array($templateInspiration)
            ? ($templateInspiration['template_id'] ?? null)
            : null;

        if ($designMode === 'from_scratch' && $templateInspiration !== null) {
            return ['errors' => [
                'template_inspiration' => 'template_inspiration is not allowed for design_mode from_scratch.',
            ]];
        }

        if ($designMode === 'template_inspired') {
            $inspirationAllowed = is_string($inspirationId)
                && (ActiveTemplateCatalogue::isSelectable($inspirationId)
                    || ($inspirationId === $main && ActiveTemplateCatalogue::isLegacy($main)));
            if (! $inspirationAllowed) {
                return ['errors' => [
                    'template_inspiration.template_id' => 'template_inspiration.template_id must be one of the official active templates.',
                ]];
            }

            if ($tier === TemplateProductTier::Starter && $inspirationId !== $main) {
                return ['errors' => [
                    'template_inspiration.template_id' => 'Starter template inspiration must match the project main template.',
                ]];
            }
        }

        if ($requestTemplateId !== null) {
            // P3-D2: request template_id cannot satisfy generation without valid project main (checked above).
            // Supplement equality rule is NOT APPROVED — optional request field remains validated only for catalogue membership elsewhere.
        }

        return [
            'errors' => [],
            'surface3' => $this->surface3ActiveTemplates($main, $tier, $designMode, $inspirationId),
        ];
    }

    /**
     * @return list<string>
     */
    public function surface3ActiveTemplates(
        string $main,
        TemplateProductTier $tier,
        string $designMode,
        ?string $inspirationId,
    ): array {
        if ($designMode === 'from_scratch') {
            return [$main];
        }

        if ($tier === TemplateProductTier::Starter) {
            return [$main];
        }

        if ($inspirationId === null || $inspirationId === $main) {
            return [$main];
        }

        return [$main, $inspirationId];
    }
}