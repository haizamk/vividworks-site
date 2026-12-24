import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { tmpdir } from "node:os";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { renderSiteToDirectory, RENDERER_VERSION } from "../dist/render/engine.js";
import { loadFixture } from "./helpers.js";

const goldenCases = [
  {
    name: "stg-e2e-1",
    spec: "sitespec/stg-e2e-1-sanitized.json",
    profile: "profiles/stg-e2e-1-profile.json",
    expectWa: true,
  },
  {
    name: "minimal-clean",
    spec: "sitespec/golden-minimal-clean.json",
    profile: "profiles/complete-contact.json",
    expectMailto: true,
  },
  {
    name: "food-two-page",
    spec: "sitespec/golden-food-restaurant-two-page.json",
    profile: "profiles/partial-contact.json",
    expectMissingWa: true,
  },
];

for (const c of goldenCases) {
  test(`golden fixture renders: ${c.name}`, () => {
    const spec = assertSiteSpecV11(loadFixture(c.spec));
    const project = loadFixture(c.profile);
    const out = join(tmpdir(), `vw-render-${c.name}-${process.pid}`);
    rmSync(out, { recursive: true, force: true });
    const { manifest } = renderSiteToDirectory(spec, { project, media: {} }, out, {
      rendererVersion: RENDERER_VERSION,
    });
    const index = readFileSync(join(out, "pages", "index.html"), "utf8");
    assert.match(index, /charset="utf-8"/);
    assert.match(index, /lang="ms"/);
    const cssEntry = manifest.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
    assert.ok(cssEntry, `Expected fingerprinted CSS entry in manifest.files, got: ${JSON.stringify(manifest.files)}`);
    assert.match(index, new RegExp(`href="\\.\\./${cssEntry.path.replace(/\./g, "\\.")}"`));
    const css = readFileSync(join(out, cssEntry.path), "utf8");
    assert.match(css, /\.site-main/);
    assert.match(css, /max-width/);
    assert.equal(manifest.schema_version, "1.1");
    if (c.expectWa) assert.match(index, /wa\.me/);
    if (c.expectMailto) assert.match(index, /mailto:/);
    if (c.expectMissingWa) {
      const contactHtml = readFileSync(join(out, "pages", "contact.html"), "utf8");
      assert.match(contactHtml, /belum dikonfigurasi/);
    }
  });
}

test("deterministic output hash for identical input", () => {
  const spec = assertSiteSpecV11(loadFixture("sitespec/golden-minimal-clean.json"));
  const project = loadFixture("profiles/complete-contact.json");
  const out1 = join(tmpdir(), `vw-det-1-${process.pid}`);
  const out2 = join(tmpdir(), `vw-det-2-${process.pid}`);
  rmSync(out1, { recursive: true, force: true });
  rmSync(out2, { recursive: true, force: true });
  const m1 = renderSiteToDirectory(spec, { project, media: {} }, out1).manifest;
  const m2 = renderSiteToDirectory(spec, { project, media: {} }, out2).manifest;
  assert.equal(m1.output_sha256, m2.output_sha256);
  assert.equal(m1.sitespec_sha256, m2.sitespec_sha256);
  const css1 = m1.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css2 = m2.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  assert.ok(css1 && css2);
  assert.equal(css1.path, css2.path);
});

test("CSS content change produces a new fingerprinted filename and HTML link", () => {
  const spec1 = assertSiteSpecV11(loadFixture("sitespec/golden-minimal-clean.json"));
  const spec2 = structuredClone(spec1);
  spec2.design.theme.primary_color = spec1.design.theme.primary_color === "#0f766e" ? "#1d4ed8" : "#0f766e";
  const project = loadFixture("profiles/complete-contact.json");

  const out1 = join(tmpdir(), `vw-fp-1-${process.pid}`);
  const out2 = join(tmpdir(), `vw-fp-2-${process.pid}`);
  rmSync(out1, { recursive: true, force: true });
  rmSync(out2, { recursive: true, force: true });

  const m1 = renderSiteToDirectory(spec1, { project, media: {} }, out1).manifest;
  const m2 = renderSiteToDirectory(spec2, { project, media: {} }, out2).manifest;

  const css1 = m1.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  const css2 = m2.files.find((f) => /^assets\/site\.[a-f0-9]{12}\.css$/.test(f.path));
  assert.ok(css1 && css2);
  assert.notEqual(css1.path, css2.path, "Expected CSS filename hash to change when CSS changes");
  assert.notEqual(m1.output_sha256, m2.output_sha256);

  const html1 = readFileSync(join(out1, "pages", "index.html"), "utf8");
  const html2 = readFileSync(join(out2, "pages", "index.html"), "utf8");
  assert.match(html1, new RegExp(`href="\\.\\./${css1.path.replace(/\./g, "\\.")}"`));
  assert.match(html2, new RegExp(`href="\\.\\./${css2.path.replace(/\./g, "\\.")}"`));
  assert.doesNotMatch(html2, new RegExp(css1.path.replace(/\./g, "\\.")));
});