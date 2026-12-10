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
    const css = readFileSync(join(out, "assets", "site.css"), "utf8");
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
});