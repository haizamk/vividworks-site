import assert from "node:assert/strict";
import { test } from "node:test";
import { allNonLegacyArchetypes, buildArchetypeFoundationCss } from "../dist/render/archetypes.js";
import { renderSectionHtml } from "../dist/render/sections.js";
import { defaultProject } from "./helpers.js";

test("all 12 non-legacy structural archetypes produce valid CSS with zero pseudo-element copy", () => {
  const archetypes = allNonLegacyArchetypes();
  assert.equal(archetypes.length, 12);

  for (const arch of archetypes) {
    const mockConfig = {
      id: "sajian-signature",
      label: "Mock",
      layoutClass: `tpl-${arch}`,
      status: "active",
      isLegacy: false,
      replacedBy: null,
      activityCategoryId: "makanan-minuman",
      flagship: false,
      archetype: arch,
      heroStyle: "editorial",
      cardStyle: "shadow",
      navStyle: "underline",
      fontPairing: {
        display: "'Playfair Display', Georgia, serif",
        body: "'Plus Jakarta Sans', system-ui, sans-serif",
        googleFontsUrl: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&display=swap",
      },
    };
    const css = buildArchetypeFoundationCss(mockConfig);
    assert.ok(css.length > 80, `Archetype ${arch} CSS too short`);
    assert.match(css, /@import url\('https:\/\/fonts\.googleapis\.com/);
    assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i, `No pseudo-element text in ${arch}`);
    assert.doesNotMatch(css, /::after\s*\{[^}]*content:/i, `No pseudo-element text in ${arch}`);

    const heroHtml = renderSectionHtml(
      {
        id: "hero",
        type: "hero",
        heading: "Tajuk Ujian",
        description: "Penerangan ujian.",
        image_ref: "hero-photo",
        cta: { label: "Mula", href: "#contact" },
      },
      { title: "Utama", slug: "home", sections: [] },
      { project: defaultProject, media: { "hero-photo": "/test.jpg" } },
      mockConfig,
    );
    assert.match(heroHtml, /arch-hero-inner/);
    assert.match(heroHtml, /arch-hero-copy/);
    assert.match(heroHtml, /arch-hero-media/);
    assert.match(heroHtml, /<img[^>]+src="\/test\.jpg"/);
  }
});
