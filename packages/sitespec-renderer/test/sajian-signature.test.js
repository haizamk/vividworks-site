import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("sajian-signature renders all 10 mandatory sections matching approved Master Mockup tokens", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/sajian-signature-full.json"));
  const project = loadFixture("profiles/sajian-signature-profile.json");
  const media = loadFixture("media/sajian-signature-media.json");
  const out = join(tmpdir(), `vw-ss-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "sajian-signature");

  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  assert.ok(cssEntry);
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  // All 10 mandatory sections present as real semantic DOM
  for (const marker of [
    'data-section="topbar"',
    'data-section="header"',
    'data-section="hero"',
    'data-section="highlights"',
    'data-section="menu"',
    'data-section="about"',
    'data-section="gallery"',
    'data-section="testimonials"',
    'data-section="contact"',
    'data-section="footer"',
  ]) {
    assert.ok(html.includes(marker), `Missing section marker: ${marker}`);
  }

  // Exact Master Mockup design tokens
  assert.match(css, /#0F3828/i);
  assert.match(css, /#FAF6EE/i);
  assert.match(css, /#A67C2E/i);
  assert.match(css, /Playfair Display/);
  assert.match(css, /Plus Jakarta Sans/);
  assert.match(css, /@import url\('https:\/\/fonts\.googleapis\.com/);

  // Real individual editable images & dynamic price pills
  assert.match(html, /class="ss-hero-img"[^>]+src="\/templates\/media\/sajian-signature\/hero-nasi-lemak\.jpg"/);
  assert.match(html, /class="ss-menu-img"[^>]+src="\/templates\/media\/sajian-signature\/menu-nasi-lemak\.jpg"/);
  assert.match(html, /class="ss-about-img"[^>]+src="\/templates\/media\/sajian-signature\/about-chef-kitchen\.jpg"/);
  assert.match(html, />RM 9\.90</);
  assert.match(html, />RM 12\.90</);
  assert.match(html, />RM 14\.90</);

  // Real contact links & Google Maps link
  assert.match(html, /https:\/\/wa\.me\/60123456789/);
  assert.match(html, /tel:\+60387654321/);
  assert.match(html, /mailto:info%40sajiansignature\.my/);
  assert.match(html, /google\.com\/maps\/search/);

  // Zero pseudo-element customer text & zero flattened mockup image
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
  assert.doesNotMatch(html, /media_1798297208124/);
});

test("sajian-signature adapts cleanly to Cafe/Burger business and hides missing optional fields without fabrication", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/sajian-signature-cafe-adaptation.json"));
  const project = loadFixture("profiles/sajian-signature-cafe-profile.json");
  const media = { "menu-burger-special": "/templates/media/sajian-signature/menu-burger-special.jpg" };
  const out = join(tmpdir(), `vw-ss-cafe-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /Kopi &amp; Burger Bangi/);
  assert.match(html, />RM 16\.50</);
  // Item without price must NOT get a fabricated RM pill
  assert.match(html, /<h3>Kopi Susu Gula Melaka<\/h3>\s*<\/div>/);
  // Missing optional sections/fields must be omitted
  assert.doesNotMatch(html, /data-section="topbar"/);
  assert.doesNotMatch(html, /data-section="testimonials"/);
  assert.doesNotMatch(html, /data-section="gallery"/);
  assert.doesNotMatch(html, /google\.com\/maps/);
  assert.doesNotMatch(html, /Kajang/);
  // Preserves Sajian Signature identity
  assert.match(html, /class="tpl-sajian-signature"/);
});

test("sajian-signature renders 3-page plan with about.html navigation and dynamic aria-current", () => {
  const full = loadFixture("sitespec/sajian-signature-full.json");
  const project = loadFixture("profiles/sajian-signature-profile.json");
  const media = loadFixture("media/sajian-signature-media.json");
  const multi = {
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 3) },
      { title: "Tentang Kami", slug: "about", sections: [full.pages[0].sections[3]] },
      { title: "Hubungi Kami", slug: "contact", sections: [full.pages[0].sections[6]] },
    ],
  };
  const spec = assertSiteSpecV11(multi);
  const out = join(tmpdir(), `vw-ss-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media }, out);
  const indexHtml = readFileSync(join(out, "pages", "index.html"), "utf8");
  const aboutHtml = readFileSync(join(out, "pages", "about.html"), "utf8");
  const contactHtml = readFileSync(join(out, "pages", "contact.html"), "utf8");

  const navOf = (doc) => (doc.match(/<nav class="ss-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  const homeNav = navOf(indexHtml);
  assert.match(homeNav, /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(homeNav, /href="about\.html">Tentang Kami<\/a>/);
  assert.match(homeNav, /href="contact\.html">Hubungi<\/a>/);
  assert.equal((homeNav.match(/aria-current="page"/g) ?? []).length, 1);

  const aboutNav = navOf(aboutHtml);
  assert.match(aboutNav, /href="index\.html">Utama<\/a>/);
  assert.match(aboutNav, /href="#about" aria-current="page">Tentang Kami<\/a>/);
  assert.match(aboutNav, /href="contact\.html">Hubungi<\/a>/);
  assert.equal((aboutNav.match(/aria-current="page"/g) ?? []).length, 1);

  const contactNav = navOf(contactHtml);
  assert.match(contactNav, /href="index\.html">Utama<\/a>/);
  assert.match(contactNav, /href="about\.html">Tentang Kami<\/a>/);
  assert.match(contactNav, /href="#contact" aria-current="page">Hubungi<\/a>/);
  assert.equal((contactNav.match(/aria-current="page"/g) ?? []).length, 1);
});
