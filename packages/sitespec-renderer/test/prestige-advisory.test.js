import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("prestige-advisory renders all Master Mockup Pilihan 3 sections and tokens", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/prestige-advisory-full.json"));
  const project = loadFixture("profiles/prestige-advisory-profile.json");
  const media = loadFixture("media/prestige-advisory-media.json");
  const out = join(tmpdir(), `vw-pa-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "prestige-advisory");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of [
    'data-section="topbar"',
    'data-section="header"',
    'data-section="hero"',
    'data-section="services"',
    'data-section="about"',
    'data-section="testimonials"',
    'data-section="gallery"',
    'data-section="contact"',
    'data-section="footer"',
  ]) {
    assert.ok(html.includes(marker), `Missing section marker: ${marker}`);
  }
  assert.match(css, /#103C42/i);
  assert.match(css, /#FAF7F2/i);
  assert.match(css, /#B87443/i);
  assert.match(css, /Playfair Display/);
  assert.match(html, /pa-service-card/);
  assert.match(html, /pa-value-item/);
  assert.match(html, /hero-consultant-portrait\.jpg/);
  assert.match(html, /cta-consultation-desk\.jpg/);
  assert.match(html, /https:\/\/wa\.me\/60123456789/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("prestige-advisory hides optional fields/sections when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/prestige-advisory-adaptation.json"));
  const project = loadFixture("profiles/prestige-advisory-adaptation-profile.json");
  const out = join(tmpdir(), `vw-pa-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Azzam Partners/);
  assert.doesNotMatch(html, /data-section="topbar"/);
  assert.doesNotMatch(html, /data-section="testimonials"/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /Nilam/);
});

test("prestige-advisory renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/prestige-advisory-full.json");
  const project = loadFixture("profiles/prestige-advisory-profile.json");
  const media = loadFixture("media/prestige-advisory-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 2) },
      { title: "Tentang Kami", slug: "about", sections: [full.pages[0].sections[2]] },
      { title: "Hubungi Kami", slug: "contact", sections: [full.pages[0].sections[6]] },
    ],
  });
  const out = join(tmpdir(), `vw-pa-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="pa-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang Kami<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang Kami<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi Kami<\/a>/);
});
