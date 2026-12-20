import assert from "node:assert/strict";
import test from "node:test";
import { isSystemReservedSubdomain, isValidSlug, kvSlugKey, slugFromHost } from "../src/slug";
import { mapPublicPath } from "../src/paths";

test("slugFromHost extracts publish slug", () => {
  assert.equal(slugFromHost("kedai-demo.gosme.my", "gosme.my"), "kedai-demo");
  assert.equal(slugFromHost("Kedai-Demo.GOSME.MY:443", "gosme.my"), "kedai-demo");
  assert.equal(slugFromHost("api.gosme.my", "gosme.my"), "api");
  assert.equal(slugFromHost("app.gosme.my", "gosme.my"), "app");
  assert.equal(slugFromHost("evil.slug.gosme.my", "gosme.my"), null);
  assert.equal(slugFromHost("demo-kedai-demo.gosme.my", "gosme.my"), "demo-kedai-demo");
  assert.equal(slugFromHost("kedai-demo.gosme.my", "gosme.my"), "kedai-demo");
});

test("isSystemReservedSubdomain guards app.gosme.my while allowing customer & dogfood slugs", () => {
  assert.equal(isSystemReservedSubdomain("app"), true);
  assert.equal(isSystemReservedSubdomain("api"), true);
  assert.equal(isSystemReservedSubdomain("admin"), true);
  assert.equal(isSystemReservedSubdomain("vividworks"), false);
  assert.equal(isSystemReservedSubdomain("ayamkhairul"), false);
  assert.equal(isSystemReservedSubdomain("kedai-demo"), false);
});

test("isValidSlug matches Laravel rules", () => {
  assert.equal(isValidSlug("kedai-demo"), true);
  assert.equal(isValidSlug("a"), true);
  assert.equal(isValidSlug("-bad"), false);
  assert.equal(isValidSlug("zzz99"), true);
});

test("kvSlugKey is stable", () => {
  assert.equal(kvSlugKey("gosme.my", "kedai-demo"), "pub:gosme.my:kedai-demo");
});

test("mapPublicPath aligns with Laravel SiteReleaseFileResponse", () => {
  assert.equal(mapPublicPath(""), "pages/index.html");
  assert.equal(mapPublicPath("/"), "pages/index.html");
  assert.equal(mapPublicPath("manifest.json"), "manifest.json");
  assert.equal(mapPublicPath("assets/site.css"), "assets/site.css");
  assert.equal(mapPublicPath("about.html"), "pages/about.html");
  assert.equal(mapPublicPath("contact"), "pages/contact.html");
});