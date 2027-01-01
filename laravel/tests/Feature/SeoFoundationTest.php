<?php

namespace Tests\Feature;

use App\Support\GrapesEditor\GrapesDraftDocument;
use App\Support\SiteRender\SiteReleaseFileResponse;
use App\Support\SiteRender\SiteReleaseSeoFiles;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class SeoFoundationTest extends TestCase
{
    public function test_grapes_draft_document_preserves_seo_head_and_loads_outfit_work_sans(): void
    {
        $base = <<<'HTML'
<!doctype html>
<html lang="ms">
<head>
<title>AutoWorks Pro — Bengkel Kereta</title>
<meta name="description" content="Servis berkala &amp; diagnostik kereta." />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="https://autoworkspro.gosme.my/" />
<meta property="og:title" content="AutoWorks Pro OG" />
<meta name="twitter:card" content="summary_large_image" />
<script type="application/ld+json">{"@type":"AutoRepair","name":"AutoWorks Pro"}</script>
</head>
<body><p>Old</p></body>
</html>
HTML;

        $html = GrapesDraftDocument::entryHtml(
            '<section><h1>Tajuk Baharu</h1></section>',
            'h1{font-family:"Outfit",sans-serif}p{font-family:"Work Sans",sans-serif}',
            $base,
        );

        $this->assertStringContainsString('<title>AutoWorks Pro — Bengkel Kereta</title>', $html);
        $this->assertStringContainsString('meta name="description" content="Servis berkala &amp; diagnostik kereta."', $html);
        $this->assertStringContainsString('link rel="canonical" href="https://autoworkspro.gosme.my/"', $html);
        $this->assertStringContainsString('property="og:title" content="AutoWorks Pro OG"', $html);
        $this->assertStringContainsString('name="twitter:card" content="summary_large_image"', $html);
        $this->assertStringContainsString('"@type":"AutoRepair"', $html);
        $this->assertStringContainsString('family=Outfit:wght@400;500;600;700;800', $html);
        $this->assertStringContainsString('family=Work+Sans:wght@400;500;600;700', $html);
    }

    public function test_site_release_file_response_maps_robots_and_sitemap(): void
    {
        $this->assertSame('robots.txt', SiteReleaseFileResponse::mapPublicPath('robots.txt'));
        $this->assertSame('sitemap.xml', SiteReleaseFileResponse::mapPublicPath('/sitemap.xml'));
    }

    public function test_site_release_seo_files_writes_real_robots_and_sitemap(): void
    {
        $tmpDir = sys_get_temp_dir().'/gosme-seo-test-'.uniqid();
        File::ensureDirectoryExists($tmpDir);

        try {
            $spec = [
                'pages' => [
                    ['slug' => 'home'],
                    ['slug' => 'servis'],
                    ['slug' => 'draf', 'seo' => ['robots' => 'noindex, nofollow']],
                ],
            ];
            SiteReleaseSeoFiles::writeToDirectory($tmpDir, $spec, 'https://autoworkspro.gosme.my');

            $robots = File::get($tmpDir.'/robots.txt');
            $sitemap = File::get($tmpDir.'/sitemap.xml');

            $this->assertStringContainsString('Sitemap: https://autoworkspro.gosme.my/sitemap.xml', $robots);
            $this->assertStringContainsString('<loc>https://autoworkspro.gosme.my/</loc>', $sitemap);
            $this->assertStringContainsString('<loc>https://autoworkspro.gosme.my/servis.html</loc>', $sitemap);
            $this->assertStringNotContainsString('draf.html', $sitemap);
        } finally {
            File::deleteDirectory($tmpDir);
        }
    }
}
