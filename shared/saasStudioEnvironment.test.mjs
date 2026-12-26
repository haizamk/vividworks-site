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
  it("wizard banner stays empty when production W1 flag is enabled", async () => {
    process.env.VITE_LARAVEL_API_URL = "https://api.vividworks.my";
    process.env.VITE_PROD_W1_ENABLED = "true";
    const mod = await import(`../src/lib/saasStudioEnvironment.ts?test=${Date.now()}`);
    assert.equal(mod.isProductionLaravelApi(), true);
    assert.equal(mod.isProductionW1Enabled(), true);
    const banner = mod.wizardApiInfoBanner();
    assert.deepEqual(banner, { label: "", body: "" });
    assert.equal(mod.generationInvokingLabel(), "Reka bentuk laman web anda sedang dijana.");
  });

  it("wizard banner shows maintenance notice when production W1 flag is disabled", async () => {
    process.env.VITE_LARAVEL_API_URL = "https://api.vividworks.my";
    process.env.VITE_PROD_W1_ENABLED = "false";
    const mod = await import(`../src/lib/saasStudioEnvironment.ts?maint=${Date.now()}`);
    assert.equal(mod.isProductionLaravelApi(), true);
    assert.equal(mod.isProductionW1Enabled(), false);
    const banner = mod.wizardApiInfoBanner();
    assert.equal(banner.label, "Makluman");
    assert.match(banner.body, /sedang diselenggara/i);
    assert.doesNotMatch(banner.body, /staging/i);
    assert.match(mod.generationInvokingLabel(), /sedang diselenggara/i);
  });

  it("formatEntitlementApiMessage maps quota.generation to Malay", async () => {
    const mod = await import(`../src/lib/saasStudioEnvironment.ts?quota=${Date.now()}`);
    const text = mod.formatEntitlementApiMessage("fallback", {
      "quota.generation": ["Free plan design-generation quota has been reached."],
    });
    assert.match(text, /Kuota penjanaan/);
  });
});