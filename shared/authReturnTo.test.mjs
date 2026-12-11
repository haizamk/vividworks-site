import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = { sessionStorage: globalThis.sessionStorage };

const { consumeAuthReturnTo, rememberAuthReturnTo, resolveLoginDestination, sanitizeAuthReturnTo } =
  await import("../src/lib/authReturnTo.ts");

describe("sanitizeAuthReturnTo", () => {
  it("allows in-app paths with query strings", () => {
    assert.equal(sanitizeAuthReturnTo("/wizard?template=minimal-clean"), "/wizard?template=minimal-clean");
  });

  it("rejects external URLs", () => {
    assert.equal(sanitizeAuthReturnTo("https://evil.example/"), null);
  });
});

describe("remember and resolve login destination", () => {
  beforeEach(() => storage.clear());

  it("prefers explicit returnTo over stored value", () => {
    rememberAuthReturnTo("/wizard?template=food-restaurant");
    assert.equal(resolveLoginDestination("/studio/editor"), "/studio/editor");
  });

  it("consumes stored return path once", () => {
    rememberAuthReturnTo("/wizard?template=minimal-clean");
    assert.equal(resolveLoginDestination(), "/wizard?template=minimal-clean");
    assert.equal(consumeAuthReturnTo(), null);
    assert.equal(resolveLoginDestination(), "/studio");
  });
});