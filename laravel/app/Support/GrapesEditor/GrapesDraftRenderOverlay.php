<?php

namespace App\Support\GrapesEditor;

use App\Models\Generation;
use App\Models\Project;
use App\Models\Tenant;
use App\Support\SiteRender\GosmeFooterBadgeEnforcer;
use App\Support\SiteRender\SitePreviewPathGuard;
use Illuminate\Support\Facades\Storage;

final class GrapesDraftRenderOverlay
{
    public function __construct(
        private SitePreviewPathGuard $previewPaths,
        private GosmeFooterBadgeEnforcer $badgeEnforcer,
    ) {}

    public function applyToRenderedOutput(Generation $generation): bool
    {
        $draft = $generation->grapes_editor_draft;
        if (! is_array($draft)) {
            return false;
        }

        $html = isset($draft['html']) && is_string($draft['html']) ? trim($draft['html']) : '';
        if ($html === '') {
            return false;
        }

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $relative = $this->previewPaths->manifestRelative($generation->project_id, (string) $generation->id);
        $relative = dirname($relative).'/pages/index.html';

        if (! $disk->exists(dirname($relative))) {
            return false;
        }

        $existingHtml = $disk->exists($relative) ? (string) $disk->get($relative) : null;
        $document = GrapesDraftDocument::entryHtml($html, $css, $existingHtml);

        $planCode = null;
        $project = Project::query()->where('project_id', $generation->project_id)->first();
        if ($project !== null && $project->tenant_id !== null) {
            $planCode = Tenant::query()->whereKey($project->tenant_id)->value('plan_code');
        }
        $document = $this->badgeEnforcer->applyToHtml($document, is_string($planCode) ? $planCode : null, true);

        $disk->put($relative, $document);

        return true;
    }
}