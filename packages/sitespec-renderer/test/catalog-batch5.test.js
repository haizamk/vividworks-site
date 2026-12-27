import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

const CASES = [
  { id: "autohaus", prefix: "ah-", fullName: "Autohaus", adaptName: "Motor Prima Gallery" },
  { id: "motorworks", prefix: "mw-", fullName: "MotorWorks", adaptName: "Bengkel Setia Auto" },
  { id: "drivepro", prefix: "dp-", fullName: "DrivePro", adaptName: "Kilau Auto Care" },
  { id: "pixelcraft", prefix: "pc-", fullName: "PixelCraft", adaptName: "Studio Visual Digital" },
  { id: "creative-district", prefix: "cd-", fullName: "Creative District", adaptName: "Kolektif Karya Kota" },
  { id: "digital-atelier", prefix: "da-", fullName: "Digital Atelier", adaptName: "Atelier Seni Digital" },
];

for (const c of CASES) {
  test(`${c.id}: renders full showcase with dedicated CSS prefix and zero forbidden copy`, () => {
    const spec = assertSiteSpecV11(loadFixture(`sitespec/${c.id}-full.json`));
    const project = loadFixture(`profiles/${c.id}-profile.json`);
    const media = loadFixture(`media/${c.id}-media.json`);
    const out = join(tmpdir(), `vw-${c.id}-full-${process.pid}`);
    rmSync(out, { recursive: true, force: true });
    const { manifest } = renderSiteToDirectory(spec, { project, media }, out);
    assert.equal(manifest.template_id, c.id);
    const html = readFileSync(join(out, "pages", "index.html"), "utf8");
    const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
    const css = readFileSync(join(out, cssEntry.path), "utf8");
    assert.ok(html.includes(c.fullName), "brand name missing");
    assert.ok(html.includes(`class="${c.prefix}`), `prefix ${c.prefix} missing`);
    assert.ok(css.includes(`.${c.prefix}`), `css prefix ${c.prefix} missing`);
    assert.doesNotMatch(html, /\b(?:lorem ipsum|undefined|NaN)\b/i);
    assert.doesNotMatch(css, /::before\s*\{[^}]*content:/i);
    assert.ok(html.includes(`/templates/media/${c.id}/hero.jpg`), "hero image missing");
  });

  test(`${c.id}: adapts cleanly with zero-fabrication sparse profile`, () => {
    const spec = assertSiteSpecV11(loadFixture(`sitespec/${c.id}-adaptation.json`));
    const project = loadFixture(`profiles/${c.id}-adaptation-profile.json`);
    const out = join(tmpdir(), `vw-${c.id}-adapt-${process.pid}`);
    rmSync(out, { recursive: true, force: true });
    const { manifest } = renderSiteToDirectory(spec, { project, media: {} }, out);
    assert.equal(manifest.template_id, c.id);
    const html = readFileSync(join(out, "pages", "index.html"), "utf8");
    assert.ok(html.includes(c.adaptName), "adapted brand name missing");
    assert.ok(!html.includes(c.fullName), "demo brand leaked into adaptation");
    assert.ok(!html.includes("601266120"), "demo phone leaked into adaptation");
  });
}
