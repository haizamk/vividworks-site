<?php

namespace Tests\Unit;

use App\Support\GrapesEditor\GrapesDraftDocument;
use PHPUnit\Framework\TestCase;

class GrapesDraftDocumentTest extends TestCase
{
    public function test_injects_google_fonts_stylesheet_when_curated_fonts_are_used(): void
    {
        $html = GrapesDraftDocument::entryHtml(
            '<h1 style="font-family: Poppins, sans-serif;">Salam</h1>',
            'h2 { font-family: \'Playfair Display\', Georgia, serif; }',
        );

        $this->assertStringContainsString('fonts.googleapis.com/css2?', $html);
        $this->assertStringContainsString('Poppins:wght@400;500;600;700', $html);
        $this->assertStringContainsString('Playfair+Display:wght@400;500;600;700', $html);
        $this->assertStringNotContainsString('Montserrat', $html);
    }

    public function test_skips_google_fonts_stylesheet_when_no_curated_fonts_are_referenced(): void
    {
        $html = GrapesDraftDocument::entryHtml(
            '<p>Teks asas</p>',
            'body { font-family: Arial, sans-serif; }',
        );

        $this->assertStringNotContainsString('fonts.googleapis.com', $html);
    }
}
