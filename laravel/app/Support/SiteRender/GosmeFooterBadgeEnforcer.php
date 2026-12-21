<?php

namespace App\Support\SiteRender;

use Illuminate\Support\Facades\File;

final class GosmeFooterBadgeEnforcer
{
    public const STARTER_BADGE_HTML = '<div data-gosme-badge="starter" style="border-top:1px solid #E4E4E0;background:#F9F9F8;padding:12px 16px;text-align:center;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#3F4740;"><a href="https://gosme.my" target="_blank" rel="noopener noreferrer" style="color:#051303;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;gap:6px;"><span style="display:inline-block;width:7px;height:7px;border-radius:999px;background:#0F6B54;"></span>Dibina Percuma oleh GOSME</a></div>';

    public const GROW_DEFAULT_BADGE_HTML = '<div data-gosme-badge="grow" style="border-top:1px solid #E4E4E0;background:#F9F9F8;padding:12px 16px;text-align:center;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#3F4740;"><a href="https://gosme.my" target="_blank" rel="noopener noreferrer" style="color:#051303;font-weight:600;text-decoration:none;">Dibina Percuma oleh GOSME</a></div>';

    public function isStarterPlan(?string $planCode): bool
    {
        $normalized = strtolower(trim((string) $planCode));

        return $normalized === '' || $normalized === 'starter' || $normalized === 'free';
    }

    /**
     * Enforce GOSME attribution policy on an HTML document string:
     * - Starter (free): MANDATORY & immutable — strips any tampered badge and always appends
     *   "Dibina Percuma oleh GOSME" linking directly to https://gosme.my.
     * - Grow / Pro / Elite: includes the default badge on fresh renders, but respects any
     *   custom text or edits the customer made in GrapesJS.
     */
    public function applyToHtml(string $html, ?string $planCode, bool $isUserEditedDraft = false): string
    {
        if ($this->isStarterPlan($planCode)) {
            $cleaned = preg_replace('/<div\b[^>]*data-gosme-badge="[^"]*"[^>]*>.*?<\/div>/is', '', $html) ?? $html;

            return $this->injectBeforeBodyClose($cleaned, self::STARTER_BADGE_HTML);
        }

        // Paid tiers (Grow / Pro / Elite): if edited by user, keep their custom footer text as-is.
        if ($isUserEditedDraft) {
            return $html;
        }

        // Fresh AI render for Grow/Pro: include default editable badge if not already present.
        if (stripos($html, 'data-gosme-badge=') !== false) {
            return $html;
        }

        return $this->injectBeforeBodyClose($html, self::GROW_DEFAULT_BADGE_HTML);
    }

    /**
     * Apply the badge policy across all rendered HTML pages in a release directory.
     */
    public function applyToDirectory(string $directory, ?string $planCode, bool $isUserEditedDraft = false): void
    {
        $pagesDir = rtrim($directory, '/').'/pages';
        if (! is_dir($pagesDir)) {
            return;
        }

        foreach (File::allFiles($pagesDir) as $file) {
            if (strtolower($file->getExtension()) !== 'html') {
                continue;
            }
            $contents = File::get($file->getPathname());
            $updated = $this->applyToHtml($contents, $planCode, $isUserEditedDraft);
            if ($updated !== $contents) {
                File::put($file->getPathname(), $updated);
            }
        }
    }

    private function injectBeforeBodyClose(string $html, string $badgeHtml): string
    {
        if (stripos($html, '</body>') !== false) {
            return preg_replace('/<\/body>/i', $badgeHtml."\n</body>", $html, 1) ?? ($html.$badgeHtml);
        }

        return $html."\n".$badgeHtml;
    }
}
