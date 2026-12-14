import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSaasEndpoint, saasBridgeFromEnv } from "./saasBridge.mjs";

describe("resolveSaasEndpoint", () => {
  it("prefers explicit absolute URL", () => {
    assert.equal(
      resolveSaasEndpoint("https://custom.example/login", "https://gosme.my", "/login"),
      "https://custom.example/login",
    );
  });

  it("builds from base when explicit empty", () => {
    assert.equal(resolveSaasEndpoint("", "https://gosme.my", "/register"), "https://gosme.my/register");
  });
});

describe("saasBridgeFromEnv", () => {
  it("marks live when base URL fills login and register", () => {
    const bridge = saasBridgeFromEnv({
      VITE_SAAS_APP_BASE_URL: "https://gosme.my",
    });
    assert.equal(bridge.live, true);
    assert.equal(bridge.registerUrl, "https://gosme.my/register");
    assert.equal(bridge.loginUrl, "https://gosme.my/login");
    assert.equal(bridge.editorUrl, "https://gosme.my/wizard");
  });

  it("stays offline when no env set", () => {
    const bridge = saasBridgeFromEnv({});
    assert.equal(bridge.live, false);
    assert.equal(bridge.registerUrl, "");
  });

  it("uses VITE_SITE_URL for same-origin gosme apex deploy", () => {
    const bridge = saasBridgeFromEnv({
      VITE_SITE_URL: "https://gosme.my",
      VITE_SAAS_APP_BASE_URL: "",
    });
    assert.equal(bridge.live, true);
    assert.equal(bridge.registerUrl, "https://gosme.my/register");
    assert.equal(bridge.loginUrl, "https://gosme.my/login");
  });
});