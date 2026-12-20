import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { templates } from "../src/data/templates.ts";
import { ACTIVE_TEMPLATE_IDS } from "../packages/sitespec-renderer/src/catalogue.ts";
import { TEMPLATE_CONFIGS } from "../packages/sitespec-renderer/src/templates/config.ts";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(
  fs.readFileSync(path.join(rootDir, "shared", "template-registry.json"), "utf8"),
);
const phpCatalogue = fs.readFileSync(
  path.join(rootDir, "laravel", "app", "Support", "SiteSpec", "ActiveTemplateCatalogue.php"),
  "utf8",
);

describe("template-registry parity across Frontend, Renderer, SVG assets, and Laravel", () => {
  it("contains at least 20 Malaysian SME templates with unique valid IDs", () => {
    assert.ok(registry.templates.length >= 20);
    const ids = registry.templates.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("matches Frontend src/data/templates.ts and SiteSpec Renderer catalogue 1:1", () => {
    const registryIds = registry.templates.map((t) => t.id);
    assert.deepEqual(
      templates.map((t) => t.id),
      registryIds,
    );
    assert.deepEqual([...ACTIVE_TEMPLATE_IDS], registryIds);
    for (const id of registryIds) {
      assert.ok(TEMPLATE_CONFIGS[id], `Missing renderer TemplateConfig for ${id}`);
    }
  });

  it("matches Laravel ActiveTemplateCatalogue::IDS 1:1", () => {
    const idsBlockMatch = phpCatalogue.match(/public const IDS = \[([\s\S]*?)\];/);
    assert.ok(idsBlockMatch, "Could not locate ActiveTemplateCatalogue::IDS in PHP file");
    const phpIds = [...idsBlockMatch[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
    assert.deepEqual(
      phpIds,
      registry.templates.map((t) => t.id),
    );
  });

  it("has desktop and mobile SVG preview files for every template", () => {
    for (const entry of registry.templates) {
      const desktopSvg = path.join(rootDir, "public", "templates", `${entry.id}-desktop.svg`);
      const mobileSvg = path.join(rootDir, "public", "templates", `${entry.id}-mobile.svg`);
      assert.ok(fs.existsSync(desktopSvg), `Missing desktop preview: ${desktopSvg}`);
      assert.ok(fs.existsSync(mobileSvg), `Missing mobile preview: ${mobileSvg}`);
    }
  });
});
