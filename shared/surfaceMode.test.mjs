import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildExternalSurfaceUrl, resolveAppSurface } from "../src/lib/surfaceMode.ts";
import { isPersistentGosmeAuthHost } from "../src/lib/gosmeApex.ts";

describe("surfaceMode & hostname resolution", () => {
  it("resolves explicit VITE_APP_SURFACE overrides first", () => {
    assert.equal(resolveAppSurface("gosme_marketing", "localhost"), "gosme_marketing");
    assert.equal(resolveAppSurface("gosme_studio", "localhost"), "gosme_studio");
    assert.equal(resolveAppSurface("gosme_demo", "localhost"), "gosme_demo");
    assert.equal(resolveAppSurface("corporate", "localhost"), "corporate");
  });

  it("falls back to production hostname detection when VITE_APP_SURFACE is empty", () => {
    assert.equal(resolveAppSurface("", "demo.gosme.my"), "gosme_demo");
    assert.equal(resolveAppSurface("gosme_studio", "demo.gosme.my"), "gosme_demo");
    assert.equal(resolveAppSurface("", "app.gosme.my"), "gosme_studio");
    assert.equal(resolveAppSurface("", "gosme.my"), "gosme_marketing");
    assert.equal(resolveAppSurface("", "www.gosme.my"), "gosme_marketing");
    assert.equal(resolveAppSurface("", "app-staging.vividworks.my"), "full");
    assert.equal(resolveAppSurface("", "127.0.0.1"), "full");
  });

  it("preserves pathname, query parameters (PayPal return / reset token), and hash across surface redirects", () => {
    assert.equal(
      buildExternalSurfaceUrl("https://app.gosme.my/", "/studio/langganan", "?paypal=return", ""),
      "https://app.gosme.my/studio/langganan?paypal=return",
    );
    assert.equal(
      buildExternalSurfaceUrl("https://app.gosme.my", "/reset-password", "?token=abc&email=u%40e.my", ""),
      "https://app.gosme.my/reset-password?token=abc&email=u%40e.my",
    );
    assert.equal(
      buildExternalSurfaceUrl("https://gosme.my", "/pricing", "", "#starter"),
      "https://gosme.my/pricing#starter",
    );
  });

  it("restricts persistent localStorage auth strictly to app.gosme.my and gosme.my (excluding customer {slug}.gosme.my)", () => {
    assert.equal(isPersistentGosmeAuthHost("app.gosme.my"), true);
    assert.equal(isPersistentGosmeAuthHost("gosme.my"), true);
    assert.equal(isPersistentGosmeAuthHost("demo.gosme.my"), false);
    assert.equal(isPersistentGosmeAuthHost("ayamkhairul.gosme.my"), false);
    assert.equal(isPersistentGosmeAuthHost("vividworks.my"), false);
  });
});
