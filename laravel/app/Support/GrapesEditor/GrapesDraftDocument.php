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

    public static function entryHtml(string $bodyHtml, string $css = ''): string
    {
        $body = trim($bodyHtml);
        $style = trim($css);
        $fontsHead = self::googleFontsLinkTag($style, $body);

        $html = <<<HTML
<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>GOSME Grapes draft</title>
{$fontsHead}<style>{$style}</style>
</head>
<body>
{$body}
</body>
</html>
HTML;

        return AnimatedTextRuntimeInjector::injectIfNeeded($html);
    }

    private static function googleFontsLinkTag(string $css, string $bodyHtml): string
    {
        $haystack = strtolower($css."\n".$bodyHtml);
        $queries = [];

        foreach (self::GOOGLE_FONT_FAMILIES as $family) {
            if (str_contains($haystack, strtolower($family))) {
                $encoded = str_replace('%20', '+', rawurlencode($family));
                $queries[] = "family={$encoded}:wght@400;500;600;700";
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