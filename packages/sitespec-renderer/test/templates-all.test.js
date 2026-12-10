import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { test } from "node:test";
import { ACTIVE_TEMPLATE_IDS } from "../dist/catalogue.js";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { renderSiteToDirectory } from "../dist/render/engine.js";
import { minimalSiteSpec, defaultProject } from "./helpers.js";

for (const templateId of ACTIVE_TEMPLATE_IDS) {
  test(`template renders: ${templateId}`, () => {
    const spec = assertSiteSpecV11(minimalSiteSpec(templateId));
    const out = join(tmpdir(), `vw-tpl-${templateId}-${process.pid}`);
    rmSync(out, { recursive: true, force: true });
    const { manifest } = renderSiteToDirectory(spec, { project: defaultProject, media: {} }, out);
    assert.equal(manifest.template_id, templateId);
  });
}

test("unknown template id throws", () => {
  const spec = minimalSiteSpec("minimal-clean");
  spec.design.selected_template_id = "not-a-real-template";
  assert.throws(() => assertSiteSpecV11(spec), /Unknown template id/);
});