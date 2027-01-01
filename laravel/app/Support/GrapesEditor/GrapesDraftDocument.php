<?php

namespace App\Support\GrapesEditor;

final class GrapesDraftDocument
{
    /**
     * Curated Google Font families exposed in the GOSME GrapesJS editor.
     *
     * @var list<string>
     */
    private const GOOGLE_FONT_FAMILIES = [
        'Outfit',
        'Work Sans',
        'Plus Jakarta Sans',
        'Inter',
        'Poppins',
        'DM Sans',
        'Montserrat',
        'Nunito',
        'Open Sans',
        'Space Grotesk',
        'Playfair Display',
        'Lora',
        'Merriweather',
        'Cormorant Garamond',
    ];

    public static function entryHtml(string $bodyHtml, string $css = '', ?string $baseDocumentHtml = null): string
    {
        $body = trim($bodyHtml);
        $style = trim($css);
        $seoHead = self::extractPreservedSeoHead($baseDocumentHtml);
        $title = $seoHead['title'] ?? 'GOSME Grapes draft';
        $metaTags = $seoHead['tags'] !== [] ? implode("\n", $seoHead['tags'])."\n" : '';
        $fontsHead = self::googleFontsLinkTag($style, $body);

        $html = <<<HTML
<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>{$title}</title>
{$metaTags}{$fontsHead}<style>{$style}</style>
</head>
<body>
{$body}
</body>
</html>
HTML;

        return AnimatedTextRuntimeInjector::injectIfNeeded($html);
    }

    /**
     * Extract SEO metadata, canonical link, Open Graph, Twitter Card, and JSON-LD blocks
     * from a rendered base document so GrapesJS edits never strip search metadata.
     *
     * @return array{title: ?string, tags: list<string>}
     */
    private static function extractPreservedSeoHead(?string $baseDocumentHtml): array
    {
        if ($baseDocumentHtml === null || trim($baseDocumentHtml) === '') {
            return ['title' => null, 'tags' => []];
        }

        if (preg_match('/<head\b[^>]*>([\s\S]*?)<\/head>/i', $baseDocumentHtml, $headMatch) !== 1) {
            return ['title' => null, 'tags' => []];
        }

        $head = $headMatch[1];
        $title = null;
        if (preg_match('/<title\b[^>]*>([\s\S]*?)<\/title>/i', $head, $titleMatch) === 1) {
            $rawTitle = trim($titleMatch[1]);
            if ($rawTitle !== '') {
                $title = $rawTitle;
            }
        }

        $tags = [];
        $seen = [];
        $addUnique = static function (string $tag) use (&$tags, &$seen): void {
            $trimmed = trim($tag);
            if ($trimmed === '') {
                return;
            }
            $key = strtolower(preg_replace('/\s+/', ' ', $trimmed) ?? $trimmed);
            if (isset($seen[$key])) {
                return;
            }
            $seen[$key] = true;
            $tags[] = $trimmed;
        };

        $patterns = [
            '/<meta\b[^>]*\bname\s*=\s*["\'](?:description|robots|twitter:[^"\']+)["\'][^>]*>/i',
            '/<meta\b[^>]*\bproperty\s*=\s*["\']og:[^"\']+["\'][^>]*>/i',
            '/<link\b[^>]*\brel\s*=\s*["\']canonical["\'][^>]*>/i',
            '/<script\b[^>]*\btype\s*=\s*["\']application\/ld\+json["\'][^>]*>[\s\S]*?<\/script>/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match_all($pattern, $head, $matches) > 0) {
                foreach ($matches[0] as $tag) {
                    $addUnique($tag);
                }
            }
        }

        return ['title' => $title, 'tags' => $tags];
    }

    private static function googleFontsLinkTag(string $css, string $bodyHtml): string
    {
        $haystack = strtolower($css."\n".$bodyHtml);
        $queries = [];

        foreach (self::GOOGLE_FONT_FAMILIES as $family) {
            if (str_contains($haystack, strtolower($family))) {
                $encoded = str_replace('%20', '+', rawurlencode($family));
                $weights = $family === 'Outfit' ? '400;500;600;700;800' : '400;500;600;700';
                $queries[] = "family={$encoded}:wght@{$weights}";
            }
        }

        if ($queries === []) {
            return '';
        }

        $url = 'https://fonts.googleapis.com/css2?'.implode('&', $queries).'&display=swap';
        $escapedUrl = htmlspecialchars($url, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return "<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\" />\n"
            ."<link rel=\"preconnect\" href=\"https://fonts.gstatic.com\" crossorigin />\n"
            ."<link rel=\"stylesheet\" href=\"{$escapedUrl}\" />\n";
    }
}
