import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("maison-elegance renders all Master Mockup Pilihan 2 sections and tokens", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/maison-elegance-full.json"));
  const project = loadFixture("profiles/maison-elegance-profile.json");
  const media = loadFixture("media/maison-elegance-media.json");
  const out = join(tmpdir(), `vw-me-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "maison-elegance");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of [
    'data-section="topbar"',
    'data-section="header"',
    'data-section="hero"',
    'data-section="services"',
    'data-section="products"',
    'data-section="about"',
    'data-section="gallery"',
    'data-section="testimonials"',
    'data-section="contact"',
    'data-section="footer"',
  ]) {
    assert.ok(html.includes(marker), `Missing section marker: ${marker}`);
  }
  assert.match(css, /#141414/i);
  assert.match(css, /#F3EEE6/i);
  assert.match(css, /#D6C7B2/i);
  assert.match(css, /Playfair Display/);
  assert.match(html, />RM89\.90</);
  assert.match(html, />RM69\.90</);
  assert.match(html, />RM99\.90</);
  assert.match(html, />RM139\.90</);
  assert.match(html, /hero-modest-fashion\.jpg/);
  assert.match(html, /promo-shopping-bag\.jpg/);
  assert.match(html, /https:\/\/wa\.me\/60123456789/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("maison-elegance hides optional fields/sections when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/maison-elegance-adaptation.json"));
  const project = loadFixture("profiles/maison-elegance-adaptation-profile.json");
  const out = join(tmpdir(), `vw-me-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Butik Seri Anggun/);
  assert.doesNotMatch(html, /data-section="topbar"/);
  assert.doesNotMatch(html, /data-section="testimonials"/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /Anggerik/);
  assert.doesNotMatch(html, /me-product-price/);
});

test("maison-elegance renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/maison-elegance-full.json");
  const project = loadFixture("profiles/maison-elegance-profile.json");
  const media = loadFixture("media/maison-elegance-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 3) },
      { title: "Tentang Kami", slug: "about", sections: [full.pages[0].sections[3]] },
      { title: "Hubungi Kami", slug: "contact", sections: [full.pages[0].sections[6]] },
    ],
  });
  const out = join(tmpdir(), `vw-me-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="me-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang Kami<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang Kami<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi Kami<\/a>/);
});
