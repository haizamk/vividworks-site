import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";

const storage = new Map();

const sessionStorageMock = {
  getItem(key) {
    return storage.get(key) ?? null;
  },
  setItem(key, value) {
    storage.set(key, value);
  },
  removeItem(key) {
    storage.delete(key);
  },
};

globalThis.sessionStorage = sessionStorageMock;
globalThis.window = { sessionStorage: sessionStorageMock };

const { clearAuthSession, getAuthSession, getBearerToken, setAuthSession } = await import(
  "../src/lib/authSession.ts"
);

describe("authSession", () => {
  beforeEach(() => {
    storage.clear();
  });

  it("round-trips session in sessionStorage", () => {
    setAuthSession({
      token: "test-token",
      email: "user@example.com",
      emailVerified: true,
    });
    const session = getAuthSession();
    assert.equal(session?.token, "test-token");
    assert.equal(session?.email, "user@example.com");
    assert.equal(session?.emailVerified, true);
    assert.equal(getBearerToken(), "test-token");
  });

  it("clearAuthSession removes token", () => {
    setAuthSession({
      token: "x",
      email: "a@b.c",
      emailVerified: false,
    });
    clearAuthSession();
    assert.equal(getAuthSession(), null);
    assert.equal(getBearerToken(), null);
  });

  it("rejects invalid stored JSON", () => {
    sessionStorage.setItem("vividworks.auth.session", "{not-json");
    assert.equal(getAuthSession(), null);
  });
});