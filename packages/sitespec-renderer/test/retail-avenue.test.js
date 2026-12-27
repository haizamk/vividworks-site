import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("retail-avenue renders all Master Mockup Pilihan 1 sections and tokens", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/retail-avenue-full.json"));
  const project = loadFixture("profiles/retail-avenue-profile.json");
  const media = loadFixture("media/retail-avenue-media.json");
  const out = join(tmpdir(), `vw-ra-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "retail-avenue");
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
  assert.match(css, /#1F3D2B/i);
  assert.match(css, /#FAF8F2/i);
  assert.match(css, /#7EA83B/i);
  assert.match(css, /Playfair Display/);
  assert.match(html, />RM27\.90</);
  assert.match(html, />RM12\.90</);
  assert.match(html, />RM8\.90</);
  assert.match(html, />RM14\.90</);
  assert.match(html, /hero-grocery-basket\.jpg/);
  assert.match(html, /promo-grocery-cart\.jpg/);
  assert.match(html, /https:\/\/wa\.me\/60123456789/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("retail-avenue hides optional fields/sections when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/retail-avenue-adaptation.json"));
  const project = loadFixture("profiles/retail-avenue-adaptation-profile.json");
  const out = join(tmpdir(), `vw-ra-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Pasar Mini Melati/);
  assert.doesNotMatch(html, /data-section="topbar"/);
  assert.doesNotMatch(html, /data-section="testimonials"/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /Kajang/);
  assert.doesNotMatch(html, /ra-product-price/);
});

test("retail-avenue renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/retail-avenue-full.json");
  const project = loadFixture("profiles/retail-avenue-profile.json");
  const media = loadFixture("media/retail-avenue-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 3) },
      { title: "Tentang Kami", slug: "about", sections: [full.pages[0].sections[3]] },
      { title: "Hubungi Kami", slug: "contact", sections: [full.pages[0].sections[6]] },
    ],
  });
  const out = join(tmpdir(), `vw-ra-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="ra-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang Kami<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang Kami<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi Kami<\/a>/);
});
