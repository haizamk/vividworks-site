import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

test("urban-mart renders Master Mockup sections, cobalt/lime palette and deals", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/urban-mart-full.json"));
  const project = loadFixture("profiles/urban-mart-profile.json");
  const media = loadFixture("media/urban-mart-media.json");
  const out = join(tmpdir(), `vw-um-full-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
  assert.equal(manifest.template_id, "urban-mart");
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");
  const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css = readFileSync(join(out, cssEntry.path), "utf8");

  for (const marker of ['data-section="topbar"', 'data-section="header"', 'data-section="hero"', 'data-section="products"', 'data-section="gallery"', 'data-section="services"', 'data-section="contact"']) {
    assert.ok(html.includes(marker), `Missing marker: ${marker}`);
  }
  assert.match(css, /#1D4ED8/i);
  assert.match(css, /#84CC16/i);
  assert.match(html, />RM6\.90</);
  assert.match(html, />-15%</);
  assert.match(html, /hero-mart-basket\.jpg/);
  assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
});

test("urban-mart hides optional fields when absent (zero-fabrication)", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/urban-mart-adaptation.json"));
  const project = loadFixture("profiles/urban-mart-adaptation-profile.json");
  const out = join(tmpdir(), `vw-um-adapt-${process.pid}`);
  rmSync(out, { recursive: true, force: true });

  renderSiteToDirectory(spec, { project, media: {} }, out);
  const html = readFileSync(join(out, "pages", "index.html"), "utf8");

  assert.match(html, /MINI MART JAYA/);
  assert.doesNotMatch(html, /data-section="topbar"/);
  assert.doesNotMatch(html, /class="um-price"/);
  assert.doesNotMatch(html, /Subang Jaya/);
});

test("urban-mart renders 3-page plan with dynamic aria-current", () => {
  const full = loadFixture("sitespec/urban-mart-full.json");
  const project = loadFixture("profiles/urban-mart-profile.json");
  const media = loadFixture("media/urban-mart-media.json");
  const spec = assertSiteSpecV11({
    ...full,
    pages: [
      { title: "Utama", slug: "home", sections: full.pages[0].sections.slice(0, 2) },
      { title: "Tentang", slug: "about", sections: [full.pages[0].sections[3]] },
      { title: "Hubungi", slug: "contact", sections: [full.pages[0].sections[4]] },
    ],
  });
  const out = join(tmpdir(), `vw-um-multi-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  renderSiteToDirectory(spec, { project, media }, out);
  const navOf = (f) => (readFileSync(join(out, "pages", f), "utf8").match(/<nav class="um-nav-desktop"[\s\S]*?<\/nav>/) ?? [""])[0];

  assert.match(navOf("index.html"), /href="about\.html">Tentang<\/a>/);
  assert.match(navOf("index.html"), /href="#hero" aria-current="page">Utama<\/a>/);
  assert.match(navOf("about.html"), /href="#about" aria-current="page">Tentang<\/a>/);
  assert.match(navOf("contact.html"), /href="#contact" aria-current="page">Hubungi<\/a>/);
});

test("urban-mart resolves WhatsApp hero CTA and heals #sec_contact anchor", () => {
  const base = loadFixture("sitespec/urban-mart-full.json");
  const specWithSecContact = assertSiteSpecV11({
    ...base,
    pages: [
      {
        ...base.pages[0],
        sections: base.pages[0].sections.map((sec) =>
          sec.type === "hero"
            ? { ...sec, cta: { label: "Tempah via WhatsApp", href: "#sec_contact" } }
            : sec.type === "contact"
              ? { ...sec, id: "sec_contact" }
              : sec,
        ),
      },
    ],
  });

  // Case 1: with primary_whatsapp configured -> resolves to wa.me with prefilled message
  const outWithWa = join(tmpdir(), `vw-um-wa-${process.pid}`);
  rmSync(outWithWa, { recursive: true, force: true });
  renderSiteToDirectory(
    specWithSecContact,
    {
      project: {
        project_id: "proj_khairul",
        display_name: "Pasar Segar Khairul",
        primary_whatsapp: "+60182501435",
      },
      media: loadFixture("media/urban-mart-media.json"),
    },
    outWithWa,
  );
  const htmlWithWa = readFileSync(join(outWithWa, "pages", "index.html"), "utf8");
  assert.match(
    htmlWithWa,
    /href="https:\/\/wa\.me\/60182501435\?text=[^"]+"[^>]*target="_blank" rel="noopener noreferrer">Tempah via WhatsApp<\/a>/,
  );

  // Case 2: without primary_whatsapp -> heals #sec_contact to #contact and keeps header/product #contact links
  const outNoWa = join(tmpdir(), `vw-um-nowa-${process.pid}`);
  rmSync(outNoWa, { recursive: true, force: true });
  renderSiteToDirectory(
    specWithSecContact,
    {
      project: {
        project_id: "proj_khairul",
        display_name: "Pasar Segar Khairul",
      },
      media: loadFixture("media/urban-mart-media.json"),
    },
    outNoWa,
  );
  const htmlNoWa = readFileSync(join(outNoWa, "pages", "index.html"), "utf8");
  assert.match(htmlNoWa, /href="#contact">Tempah via WhatsApp<\/a>/);
  assert.doesNotMatch(htmlNoWa, /href="#sec_contact"/);
  assert.doesNotMatch(htmlNoWa, /href="#"/);
});
