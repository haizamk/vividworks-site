<?php

namespace App\Support\GrapesEditor;

final class GrapesDraftDocument
{
    public static function entryHtml(string $bodyHtml, string $css = ''): string
    {
        $body = trim($bodyHtml);
        $style = trim($css);

        $html = <<<HTML
<!DOCTYPE html>
<html lang="ms">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>GOSME Grapes draft</title>
<style>{$style}</style>
</head>
<body>
{$body}
</body>
</html>
HTML;

        return AnimatedTextRuntimeInjector::injectIfNeeded($html);
    }
}