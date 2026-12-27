import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("urban-bistro renders Master Mockup sections, palette, prices and media", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/urban-bistro-full.json"));
  const project = loadFixture("profiles/urban-bistro-profile.json");
  const media = loadFixture("media/urban-bistro-media.json");
  const out = join(tmpdir(), `vw-ub-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "urban-bistro");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of ['data-section="header"', 'data-section="hero"', 'data-section="products"', 'data-section="about"', 'data-section="gallery"', 'data-section="contact"']) {
    assert.ok(html.includes(marker), `Missing marker: ${marker}`);
  }
  assert.match(css, /#1C1917/i);
  assert.match(css, /#D95D24/i);
  assert.match(css, /#FAF7F2/i);
  assert.match(html, />RM18\.00</);
  assert.match(html, />RM24\.00</);
  assert.match(html, />RM14\.00</);
  assert.match(html, /hero-urban-cafe\.jpg/);
  assert.match(html, /https:\/\/wa\.me\/60123456789/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("urban-bistro hides optional fields when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/urban-bistro-adaptation.json"));
  const project = loadFixture("profiles/urban-bistro-adaptation-profile.json");
  const out = join(tmpdir(), `vw-ub-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /KAFE SENJA KOTA/);
  assert.doesNotMatch(html, /ub-price-pill/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /Bukit Bintang/);
});

test("urban-bistro renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/urban-bistro-full.json");
  const project = loadFixture("profiles/urban-bistro-profile.json");
  const media = loadFixture("media/urban-bistro-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 2) },
      { title: "Tentang", slug: "about", sections: [full.pages[0].sections[2]] },
      { title: "Hubungi", slug: "contact", sections: [full.pages[0].sections[4]] },
    ],
  });
  const out = join(tmpdir(), `vw-ub-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="ub-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi<\/a>/);
});
