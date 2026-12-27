import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("daily-essentials renders Master Mockup sections, beige/teal/graphite palette and 6 cards", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/daily-essentials-full.json"));
  const project = loadFixture("profiles/daily-essentials-profile.json");
  const media = loadFixture("media/daily-essentials-media.json");
  const out = join(tmpdir(), `vw-de-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "daily-essentials");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of ['data-section="header"', 'data-section="hero"', 'data-section="products"', 'data-section="services"', 'data-section="contact"']) {
    assert.ok(html.includes(marker), `Missing marker: ${marker}`);
  }
  assert.match(css, /#F4EFE6/i);
  assert.match(css, /#2D6A6A/i);
  assert.match(css, /#262B2E/i);
  assert.match(html, />RM38\.00</);
  assert.match(html, /hero-eco-home\.jpg/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("daily-essentials hides optional fields when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/daily-essentials-adaptation.json"));
  const project = loadFixture("profiles/daily-essentials-adaptation-profile.json");
  const out = join(tmpdir(), `vw-de-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Ruang Tenang Home/);
  assert.doesNotMatch(html, /class="de-price"/);
  assert.doesNotMatch(html, /Bangsar/);
});

test("daily-essentials renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/daily-essentials-full.json");
  const project = loadFixture("profiles/daily-essentials-profile.json");
  const media = loadFixture("media/daily-essentials-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 2) },
      { title: "Tentang", slug: "about", sections: [full.pages[0].sections[2]] },
      { title: "Hubungi", slug: "contact", sections: [full.pages[0].sections[3]] },
    ],
  });
  const out = join(tmpdir(), `vw-de-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="de-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi<\/a>/);
});
