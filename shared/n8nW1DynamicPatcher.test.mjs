import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FORBIDDEN_W2_ID,
  W1_WORKFLOW_ID,
  patchW1CodeString,
  patchW1WorkflowObject,
} from "../docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs";

describe("n8n W1 dynamic 20->50+ template patcher", () => {
  it("refuses to touch W2 or any workflow other than W1", () => {
    assert.throws(
      () => patchW1WorkflowObject({ id: FORBIDDEN_W2_ID, name: "W2 Async", nodes: [] }),
      /Only W1/,
    );
  });

  it("upgrades legacy 6-template array nodes to dynamic payload-driven resolution idempotently", () => {
    const legacyNodeCode = `
const APPROVED_TEMPLATES = ['minimal-clean', 'premium-luxury', 'modern-commerce', 'corporate-pro', 'food-restaurant', 'creative-tech'];
const body = $input.first().json.body;
const active = Array.isArray(body.active_templates) ? body.active_templates : APPROVED_TEMPLATES;
return [{ json: { active } }];
`;
    const firstPass = patchW1CodeString(legacyNodeCode);
    assert.equal(firstPass.changed, true);
    assert.match(firstPass.jsCode, /gosmeResolveActiveTemplates/);
    assert.match(firstPass.jsCode, /klinik-kesihatan/);
    assert.match(firstPass.jsCode, /pelancongan-umrah/);
    assert.match(firstPass.jsCode, /const APPROVED_TEMPLATES = GOSME_FALLBACK_TEMPLATES;/);

    // Second pass must be idempotent (changed: false)
    const secondPass = patchW1CodeString(firstPass.jsCode);
    assert.equal(secondPass.changed, false);
    assert.equal(secondPass.jsCode, firstPass.jsCode);
  });

  it("supports future 50+ template IDs sent dynamically in webhook payload without re-editing n8n", () => {
    const patched = patchW1CodeString(
      `const APPROVED = ["minimal-clean", "premium-luxury", "modern-commerce", "corporate-pro", "food-restaurant", "creative-tech"];`,
    );
    const fn = new Function(
      `${patched.jsCode}; return { resolveActive: gosmeResolveActiveTemplates, resolveProfile: gosmeResolveTemplateProfile };`,
    )();

    // Simulate future template #50 sent from Laravel without touching n8n again
    const futurePayload = {
      active_templates: ["klinik-kesihatan", "farmasi-komuniti-50"],
      template_profiles: {
        "farmasi-komuniti-50": {
          id: "farmasi-komuniti-50",
          name: "Farmasi Komuniti",
          default_primary_color: "#0D9488",
          default_font_token: "sans-modern",
          style_hint: "Community pharmacy layout",
        },
      },
    };

    assert.deepEqual(fn.resolveActive(futurePayload), ["klinik-kesihatan", "farmasi-komuniti-50"]);
    assert.equal(fn.resolveProfile("farmasi-komuniti-50", futurePayload)?.name, "Farmasi Komuniti");
    // Built-in 20-template fallback also resolves without payload profile
    assert.equal(fn.resolveProfile("pelancongan-umrah", {})?.business_category, "travel_umrah");
  });

  it("patches only W1 Code nodes with legacy template lists and leaves unrelated nodes untouched", () => {
    const mockW1 = {
      id: W1_WORKFLOW_ID,
      name: "VividAI - Design Agent",
      active: true,
      nodes: [
        {
          name: "Design Request",
          type: "n8n-nodes-base.webhook",
          parameters: { path: "vividai/design-agent" },
        },
        {
          name: "Validate Payload",
          type: "n8n-nodes-base.code",
          parameters: {
            jsCode: `const allowed = ['minimal-clean', 'premium-luxury', 'modern-commerce', 'corporate-pro', 'food-restaurant', 'creative-tech'];`,
          },
        },
        {
          name: "Format Response",
          type: "n8n-nodes-base.code",
          parameters: {
            jsCode: `return items;`,
          },
        },
      ],
      connections: {},
    };

    const res = patchW1WorkflowObject(mockW1);
    assert.equal(res.changedCount, 1);
    assert.equal(res.nodeReports[0].name, "Validate Payload");
    assert.equal(res.nodeReports[0].changed, true);
    assert.equal(res.nodeReports[1].name, "Format Response");
    assert.equal(res.nodeReports[1].changed, false);
  });
});
