<?php

namespace App\Support\ProjectProfile;

use App\Models\Project;
use App\Models\ProjectProfile;
use App\Support\SiteSpec\ActiveTemplateCatalogue;

/**
 * Loads a project's optional profile and maps it to the renderer CLI JSON contract.
 *
 * The renderer package stays database-free; Laravel callers use this class before
 * invoking the Node CLI.
 */
final class ProjectProfileData
{
    /**
     * Eager-load profile when you already have a project model.
     */
    public static function forProject(Project $project): ?ProjectProfile
    {
        if ($project->relationLoaded('profile')) {
            return $project->profile;
        }

        return $project->profile()->first();
    }

    /**
     * Resolve by public business project_id (e.g. vw_…).
     */
    public static function forBusinessProjectId(string $businessProjectId): ?ProjectProfile
    {
        $project = Project::query()->where('project_id', $businessProjectId)->first();

        return $project?->profile;
    }

    /**
     * @return array{
     *   project_id: string,
     *   display_name: string,
     *   business_name: string|null,
     *   business_category: string|null,
     *   business_address: string|null,
     *   primary_whatsapp: string|null,
     *   primary_email: string|null,
     *   primary_phone: string|null
     * }
     */
    public static function toRendererProfileJson(Project $project, ?ProjectProfile $profile = null): array
    {
        $profile ??= self::forProject($project);
        $templateProfile = is_string($project->selected_template_id)
            ? ActiveTemplateCatalogue::profile($project->selected_template_id)
            : null;
        $businessCategory = $profile?->getAttribute('business_category');
        if (! is_string($businessCategory) || trim($businessCategory) === '') {
            $businessCategory = $templateProfile['business_category'] ?? null;
        }

        return [
            'project_id' => $project->project_id,
            'display_name' => $project->display_name,
            'business_name' => $profile?->business_name,
            'business_category' => $businessCategory,
            'business_address' => $profile?->business_address,
            'primary_whatsapp' => $profile?->primary_whatsapp,
            'primary_email' => $profile?->primary_email,
            'primary_phone' => $profile?->primary_phone,
        ];
    }
}