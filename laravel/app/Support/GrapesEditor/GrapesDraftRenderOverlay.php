<?php

namespace App\Support\GrapesEditor;

use App\Models\Generation;
use App\Support\SiteRender\SitePreviewPathGuard;
use Illuminate\Support\Facades\Storage;

final class GrapesDraftRenderOverlay
{
    public function __construct(
        private SitePreviewPathGuard $previewPaths,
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

        $css = isset($draft['css']) && is_string($draft['css']) ? $draft['css'] : '';
        $document = GrapesDraftDocument::entryHtml($html, $css);

        $disk = Storage::disk((string) config('sitespec-renderer.output_disk', 'local'));
        $relative = $this->previewPaths->manifestRelative($generation->project_id, (string) $generation->id);
        $relative = dirname($relative).'/pages/index.html';

        if (! $disk->exists(dirname($relative))) {
            return false;
        }

        $disk->put($relative, $document);

        return true;
    }
}