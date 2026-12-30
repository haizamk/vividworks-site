import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
  LEGACY_REPLACEMENT_MAP,
  OFFICIAL_ACTIVITY_CATEGORIES,
  PLANNED_TEMPLATE_COUNT,
  allRenderableTemplates,
  legacyTemplates,
  templates,
} from "../src/data/templates.ts";
import {
  ACTIVE_TEMPLATE_IDS,
  LEGACY_TEMPLATE_IDS,
  RENDERABLE_TEMPLATE_IDS,
  SELECTABLE_TEMPLATE_IDS,
} from "../packages/sitespec-renderer/src/catalogue.ts";
import { TEMPLATE_CONFIGS } from "../packages/sitespec-renderer/src/templates/config.ts";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(
  fs.readFileSync(path.join(rootDir, "shared", "template-registry.json"), "utf8"),
);
const phpCatalogue = fs.readFileSync(
  path.join(rootDir, "laravel", "app", "Support", "SiteSpec", "ActiveTemplateCatalogue.php"),
  "utf8",
);

describe("dual-registry template parity (Schema v2.0)", () => {
  const allEntries = registry.templates;
  const activeEntries = allEntries.filter((t) => t.status === "active");
  const stagedEntries = allEntries.filter((t) => t.status === "staged");
  const legacyEntries = allEntries.filter((t) => t.isLegacy || t.status === "legacy_preserved");
  const renderableEntries = allEntries.filter(
    (t) => t.status === "active" || t.status === "staged" || t.status === "legacy_preserved",
  );
  const plannedEntries = allEntries.filter((t) => t.status === "planned");

  it("contains 70 canonical + legacy records (20 preserved legacy + 50 new canonical)", () => {
    assert.equal(registry.schema_version, "2.0");
    assert.equal(legacyEntries.length, 20);
    assert.equal(allEntries.length - legacyEntries.length, 50);
    assert.equal(PLANNED_TEMPLATE_COUNT, plannedEntries.length);
    const ids = allEntries.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  it("maps every template to one of the 13 official Business Activity categories", () => {
    const validActivityIds = new Set(OFFICIAL_ACTIVITY_CATEGORIES.map((c) => c.id));
    assert.equal(validActivityIds.size, 13);
    assert.ok(validActivityIds.has("website-peribadi"));
    for (const entry of allEntries) {
      assert.ok(
        validActivityIds.has(entry.activityCategoryId),
        `Invalid activityCategoryId "${entry.activityCategoryId}" on ${entry.id}`,
      );
    }
  });

  it("ensures every legacy ID has a valid replacedBy canonical mapping", () => {
    const allIds = new Set(allEntries.map((t) => t.id));
    for (const entry of legacyEntries) {
      assert.ok(entry.replacedBy, `Legacy template ${entry.id} must declare replacedBy`);
      assert.ok(allIds.has(entry.replacedBy), `Unknown replacedBy target ${entry.replacedBy}`);
      assert.equal(LEGACY_REPLACEMENT_MAP[entry.id], entry.replacedBy);
    }
  });

  it("NEVER leaks planned templates into customer UI, renderer, or Laravel ActiveTemplateCatalogue", () => {
    const plannedIds = new Set(plannedEntries.map((t) => t.id));
    assert.ok(plannedIds.size >= 0);
    for (const pid of plannedIds) {
      assert.ok(!templates.some((t) => t.id === pid), `Planned ${pid} leaked into templates.ts`);
      assert.ok(
        !SELECTABLE_TEMPLATE_IDS.includes(pid),
        `Planned ${pid} leaked into SELECTABLE_TEMPLATE_IDS`,
      );
      assert.ok(
        !ACTIVE_TEMPLATE_IDS.includes(pid),
        `Planned ${pid} leaked into ACTIVE_TEMPLATE_IDS`,
      );
      assert.ok(!TEMPLATE_CONFIGS[pid], `Planned ${pid} leaked into TEMPLATE_CONFIGS`);
    }
    const idsBlockMatch = phpCatalogue.match(/public const IDS = \[([\s\S]*?)\];/);
    assert.ok(idsBlockMatch);
    const phpIds = [...idsBlockMatch[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
    for (const pid of plannedIds) {
      assert.ok(!phpIds.includes(pid), `Planned ${pid} leaked into ActiveTemplateCatalogue::IDS`);
    }
  });

  it("keeps staged review-only templates renderable but NEVER selectable by customers", () => {
    const stagedIds = new Set(stagedEntries.map((t) => t.id));
    const selBlockMatch = phpCatalogue.match(/public const SELECTABLE_IDS = \[([\s\S]*?)\];/);
    assert.ok(selBlockMatch);
    const phpSelIds = [...selBlockMatch[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]);
    for (const sid of stagedIds) {
      assert.ok(!templates.some((t) => t.id === sid), `Staged ${sid} leaked into customer templates.ts`);
      assert.ok(!SELECTABLE_TEMPLATE_IDS.includes(sid), `Staged ${sid} leaked into SELECTABLE_TEMPLATE_IDS`);
      assert.ok(!phpSelIds.includes(sid), `Staged ${sid} leaked into ActiveTemplateCatalogue::SELECTABLE_IDS`);
      assert.ok(ACTIVE_TEMPLATE_IDS.includes(sid), `Staged ${sid} missing from ACTIVE_TEMPLATE_IDS`);
      assert.ok(TEMPLATE_CONFIGS[sid], `Staged ${sid} missing from TEMPLATE_CONFIGS`);
    }
  });

  it("matches Frontend, Renderer, and Laravel SELECTABLE / RENDERABLE / LEGACY IDs 1:1", () => {
    const expectedSelectable = activeEntries.map((t) => t.id);
    const expectedRenderable = renderableEntries.map((t) => t.id);
    const expectedLegacy = legacyEntries.map((t) => t.id);

    assert.deepEqual(templates.map((t) => t.id), expectedSelectable);
    assert.deepEqual([...SELECTABLE_TEMPLATE_IDS], expectedSelectable);
    assert.deepEqual(allRenderableTemplates.map((t) => t.id), expectedRenderable);
    assert.deepEqual([...ACTIVE_TEMPLATE_IDS], expectedRenderable);
    assert.deepEqual([...RENDERABLE_TEMPLATE_IDS], expectedRenderable);
    assert.deepEqual(legacyTemplates.map((t) => t.id), expectedLegacy);
    assert.deepEqual([...LEGACY_TEMPLATE_IDS], expectedLegacy);

    for (const id of expectedRenderable) {
      assert.ok(TEMPLATE_CONFIGS[id], `Missing renderer TemplateConfig for ${id}`);
    }

    const idsBlock = phpCatalogue.match(/public const IDS = \[([\s\S]*?)\];/);
    const selBlock = phpCatalogue.match(/public const SELECTABLE_IDS = \[([\s\S]*?)\];/);
    const legBlock = phpCatalogue.match(/public const LEGACY_IDS = \[([\s\S]*?)\];/);
    assert.ok(idsBlock && selBlock && legBlock);

    assert.deepEqual([...idsBlock[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]), expectedRenderable);
    assert.deepEqual([...selBlock[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]), expectedSelectable);
    assert.deepEqual([...legBlock[1].matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]), expectedLegacy);
  });

  it("has preview assets on disk for every legacy SVG template and every active PNG canonical template", () => {
    for (const entry of legacyEntries) {
      const desktopSvg = path.join(rootDir, "public", "templates", `${entry.id}-desktop.svg`);
      const mobileSvg = path.join(rootDir, "public", "templates", `${entry.id}-mobile.svg`);
      assert.ok(fs.existsSync(desktopSvg), `Missing desktop preview: ${desktopSvg}`);
      assert.ok(fs.existsSync(mobileSvg), `Missing mobile preview: ${mobileSvg}`);
    }
    for (const entry of activeEntries) {
      if (entry.isLegacy) continue;
      const desktopPng = path.join(rootDir, "public", "templates", `${entry.id}-desktop.png`);
      const mobilePng = path.join(rootDir, "public", "templates", `${entry.id}-mobile.png`);
      assert.ok(fs.existsSync(desktopPng), `Missing desktop PNG preview: ${desktopPng}`);
      assert.ok(fs.existsSync(mobilePng), `Missing mobile PNG preview: ${mobilePng}`);
    }
  });

  it("declares a valid X.Y version (starting at 1.0) on every template across registry, UI, renderer, and PHP", () => {
    const semverShort = /^\d+\.\d+$/;
    for (const entry of allEntries) {
      assert.match(String(entry.version ?? ""), semverShort, `Invalid version on registry entry ${entry.id}`);
    }
    for (const tpl of allRenderableTemplates) {
      assert.match(String(tpl.version ?? ""), semverShort, `Invalid version on templates.ts entry ${tpl.id}`);
      assert.equal(TEMPLATE_CONFIGS[tpl.id]?.version, tpl.version, `Version mismatch in TEMPLATE_CONFIGS for ${tpl.id}`);
    }
    for (const entry of renderableEntries) {
      const re = new RegExp(`'${entry.id}'\\s*=>\\s*\\[[\\s\\S]*?'version'\\s*=>\\s*'${entry.version}'`);
      assert.match(phpCatalogue, re, `Version mismatch in ActiveTemplateCatalogue.php for ${entry.id}`);
    }
  });
});
