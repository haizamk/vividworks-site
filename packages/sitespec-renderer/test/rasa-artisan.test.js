import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("rasa-artisan renders Master Mockup sections, palette, arch hero and prices", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/rasa-artisan-full.json"));
  const project = loadFixture("profiles/rasa-artisan-profile.json");
  const media = loadFixture("media/rasa-artisan-media.json");
  const out = join(tmpdir(), `vw-rt-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "rasa-artisan");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of ['data-section="header"', 'data-section="hero"', 'data-section="about"', 'data-section="products"', 'data-section="gallery"', 'data-section="contact"']) {
    assert.ok(html.includes(marker), `Missing marker: ${marker}`);
  }
  assert.match(css, /#B85032/i);
  assert.match(css, /#F5EFE6/i);
  assert.match(css, /#4E5D44/i);
  assert.match(css, /Playfair Display/);
  assert.match(html, /rt-hero-arch/);
  assert.match(html, />RM18\.00</);
  assert.match(html, /hero-artisan-bakery\.jpg/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("rasa-artisan hides optional fields when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/rasa-artisan-adaptation.json"));
  const project = loadFixture("profiles/rasa-artisan-adaptation-profile.json");
  const out = join(tmpdir(), `vw-rt-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Dapur Kuih Melati/);
  assert.doesNotMatch(html, /class="rt-price"/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /Taman Tun/);
});

test("rasa-artisan renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/rasa-artisan-full.json");
  const project = loadFixture("profiles/rasa-artisan-profile.json");
  const media = loadFixture("media/rasa-artisan-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 1) },
      { title: "Kisah Kami", slug: "about", sections: [full.pages[0].sections[1]] },
      { title: "Hubungi", slug: "contact", sections: [full.pages[0].sections[4]] },
    ],
  });
  const out = join(tmpdir(), `vw-rt-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="rt-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Kisah Kami<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Kisah Kami<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi<\/a>/);
});
