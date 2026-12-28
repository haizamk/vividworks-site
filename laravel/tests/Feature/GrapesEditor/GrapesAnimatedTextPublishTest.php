<?php

namespace Tests\Feature\GrapesEditor;

use App\Support\GrapesEditor\AnimatedTextRuntimeInjector;
use App\Support\GrapesEditor\GrapesDraftDocument;
use Tests\TestCase;

class GrapesAnimatedTextPublishTest extends TestCase
{
    public function test_entry_html_skips_runtime_when_animated_text_absent(): void
    {
        $html = GrapesDraftDocument::entryHtml('<section><h1>Biasa</h1></section>', 'body{color:#111}');

        $this->assertStringNotContainsString(AnimatedTextRuntimeInjector::RUNTIME_MARKER, $html);
        $this->assertStringNotContainsString(AnimatedTextRuntimeInjector::STYLE_MARKER, $html);
    }

    public function test_entry_html_injects_standalone_runtime_once_and_preserves_attributes(): void
    {
        $component = '<div data-gosme-animated-text="1" data-messages="[&quot;Bina Laman Web Percuma anda dalam 5 minit&quot;,&quot;Percuma Sub Domain untuk Perniagaan Anda&quot;]" data-highlight-words="Percuma, 5 minit, Sub Domain" data-highlight-color="#00d4a4" data-typing-speed="70" data-erasing-speed="35" data-pause-duration="1500" data-loop="true" data-alignment="center" data-cursor="true"></div>';

        $html = GrapesDraftDocument::entryHtml($component, '.demo{padding:12px}');

        $this->assertStringContainsString(AnimatedTextRuntimeInjector::STYLE_MARKER, $html);
        $this->assertStringContainsString(AnimatedTextRuntimeInjector::RUNTIME_MARKER, $html);
        $this->assertStringContainsString('data-typing-speed="70"', $html);
        $this->assertStringContainsString('data-highlight-words="Percuma, 5 minit, Sub Domain"', $html);
        $this->assertStringContainsString('prefers-reduced-motion:reduce', $html);
        $this->assertStringNotContainsString('grapesjs', strtolower($html));

        $twice = AnimatedTextRuntimeInjector::injectIfNeeded($html);
        $this->assertSame($html, $twice);
        $this->assertSame(1, substr_count($twice, AnimatedTextRuntimeInjector::RUNTIME_MARKER));
    }
}
