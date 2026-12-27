import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { loadFixture } from "./helpers.js";

const CASES = [
  { id: "freshharvest", prefix: "fh-", fullName: "FreshHarvest", adaptName: "Ladang Segar Lestari" },
  { id: "agrovista", prefix: "av-", fullName: "AgroVista", adaptName: "Maju Agro Solutions" },
  { id: "greenfields", prefix: "gf-", fullName: "GreenFields", adaptName: "Kebun Hijau Organik" },
  { id: "nova-business", prefix: "nb-", fullName: "Nova Business", adaptName: "Sinar Bisnes Solusi" },
  { id: "elevate-studio", prefix: "el-", fullName: "Elevate Studio", adaptName: "Angkat Jenama Studio" },
  { id: "signature-works", prefix: "sw-", fullName: "Signature Works", adaptName: "Karya Istimewa Studio" },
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
    assert.ok(!html.includes("601266130"), "demo phone leaked into adaptation");
  });
}
