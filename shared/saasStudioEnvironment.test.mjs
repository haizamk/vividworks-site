import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

const originalEnv = process.env.VITE_LARAVEL_API_URL;
const originalW1 = process.env.VITE_PROD_W1_ENABLED;

afterEach(() => {
  if (originalEnv === undefined) delete process.env.VITE_LARAVEL_API_URL;
  else process.env.VITE_LARAVEL_API_URL = originalEnv;
  if (originalW1 === undefined) delete process.env.VITE_PROD_W1_ENABLED;
  else process.env.VITE_PROD_W1_ENABLED = originalW1;
});

describe("saasStudioEnvironment copy", () => {
  it("wizard banner uses production W1 when flag set", async () => {
    process.env.VITE_LARAVEL_API_URL = "https://api.vividworks.my";
    process.env.VITE_PROD_W1_ENABLED = "true";
    const mod = await import(`../src/lib/saasStudioEnvironment.ts?test=${Date.now()}`);
    const banner = mod.wizardApiInfoBanner();
    assert.match(banner.label, /production \(W1\)/i);
    assert.doesNotMatch(banner.body, /staging/i);
  });

  it("formatEntitlementApiMessage maps quota.generation to Malay", async () => {
    const mod = await import(`../src/lib/saasStudioEnvironment.ts?quota=${Date.now()}`);
    const text = mod.formatEntitlementApiMessage("fallback", {
      "quota.generation": ["Free plan design-generation quota has been reached."],
    });
    assert.match(text, /Kuota penjanaan/);
  });
});