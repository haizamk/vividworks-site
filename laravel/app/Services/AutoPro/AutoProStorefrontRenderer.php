<?php

namespace App\Services\AutoPro;

use App\Models\AutoPro\AutoProWorkshop;

final class AutoProStorefrontRenderer
{
    public const TEMPLATE_ID = 'autopro-garage';
    public const TEMPLATE_VERSION = '1.0';

    public function renderHtml(AutoProWorkshop $workshop, string $slug, string $apiBaseUrl): string
    {
        $spaBase = rtrim((string) config('app.frontend_url', 'https://gosme.my'), '/');
        $name = trim($workshop->workshop_name ?: 'AutoPro Garage');
        $primary = preg_match('/^#[0-9A-Fa-f]{6}$/', (string) $workshop->primary_color)
            ? strtoupper((string) $workshop->primary_color)
            : '#F06418';
        $heroSubtitle = trim((string) ($workshop->hero_subtitle ?: 'Tempah pemeriksaan, dapatkan anggaran kos dan pantau status servis kenderaan anda.'));
        $escapedName = htmlspecialchars($name, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $escapedSubtitle = htmlspecialchars($heroSubtitle, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $targetUrl = $spaBase.'/autopro/'.rawurlencode($slug);
        $escapedTarget = htmlspecialchars($targetUrl, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $escapedApi = htmlspecialchars(rtrim($apiBaseUrl, '/'), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        return <<<HTML
<!doctype html>
<html lang="ms">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{$escapedName} — Tempahan Servis &amp; Pembaikan Kereta</title>
  <meta name="description" content="{$escapedSubtitle}">
  <meta name="gosme-template" content="autopro-garage">
  <meta name="gosme-template-version" content="1.0">
  <meta name="gosme-api-base" content="{$escapedApi}">
  <meta http-equiv="refresh" content="0;url={$escapedTarget}">
  <style>
    :root { --ap-primary: {$primary}; --ap-charcoal: #141920; }
    body { margin:0; min-height:100dvh; display:grid; place-items:center; background:var(--ap-charcoal); color:#fff; font-family:system-ui,-apple-system,sans-serif; padding:24px; text-align:center; }
    a { color:var(--ap-primary); font-weight:700; text-decoration:none; }
  </style>
</head>
<body>
  <main>
    <h1>{$escapedName}</h1>
    <p>{$escapedSubtitle}</p>
    <p><a href="{$escapedTarget}">Buka Laman Tempahan &amp; Semak Status →</a></p>
  </main>
  <script>location.replace({$this->jsString($targetUrl)});</script>
</body>
</html>
HTML;
    }

    private function jsString(string $val): string
    {
        return (string) json_encode($val, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
    }
}
