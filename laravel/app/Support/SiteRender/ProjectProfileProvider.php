<?php

namespace App\Support\SiteRender;

use App\Models\Project;
use App\Support\ProjectProfile\ProjectProfileData;
use Illuminate\Support\Facades\Schema;

/**
 * Resolves optional project_profiles data into renderer-facing JSON.
 */
final class ProjectProfileProvider
{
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
    public function profileJsonForProject(Project $project): array
    {
        if (! Schema::hasTable('project_profiles')) {
            throw new SiteRenderException(
                'The project_profiles table is not available. Run migrations locally before rendering.',
            );
        }

        $project->loadMissing('profile');

        return ProjectProfileData::toRendererProfileJson($project);
    }
}