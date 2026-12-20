import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";

const sessionMap = new Map();
const localMap = new Map();

function createStorageMock(backingMap) {
  return {
    getItem(key) {
      return backingMap.get(key) ?? null;
    },
    setItem(key, value) {
      backingMap.set(key, value);
    },
    removeItem(key) {
      backingMap.delete(key);
    },
  };
}

const sessionStorageMock = createStorageMock(sessionMap);
const localStorageMock = createStorageMock(localMap);

let mockHostname = "localhost";

globalThis.sessionStorage = sessionStorageMock;
globalThis.localStorage = localStorageMock;
globalThis.window = {
  sessionStorage: sessionStorageMock,
  localStorage: localStorageMock,
  get location() {
    return { hostname: mockHostname };
  },
};

const { clearAuthSession, getAuthSession, getBearerToken, setAuthSession } = await import(
  "../src/lib/authSession.ts"
);

describe("authSession", () => {
  beforeEach(() => {
    sessionMap.clear();
    localMap.clear();
    mockHostname = "localhost";
  });

  it("round-trips session in sessionStorage on non-GOSME hosts (localhost / vividworks.my)", () => {
    mockHostname = "vividworks.my";
    setAuthSession({
      token: "test-token",
      email: "user@example.com",
      emailVerified: true,
    });
    assert.equal(localMap.has("vividworks.auth.session"), false);
    assert.equal(sessionMap.has("vividworks.auth.session"), true);
    const session = getAuthSession();
    assert.equal(session?.token, "test-token");
    assert.equal(getBearerToken(), "test-token");
  });

  it("persists session in origin-isolated localStorage on app.gosme.my", () => {
    mockHostname = "app.gosme.my";
    setAuthSession({
      token: "studio-token",
      email: "owner@gosme.my",
      emailVerified: true,
    });
    assert.equal(localMap.has("vividworks.auth.session"), true);
    assert.equal(sessionMap.has("vividworks.auth.session"), false);
    assert.equal(getAuthSession()?.token, "studio-token");
  });

  it("also supports localStorage read/cleanup on gosme.my", () => {
    mockHostname = "gosme.my";
    setAuthSession({
      token: "legacy-gosme-token",
      email: "owner@gosme.my",
      emailVerified: true,
    });
    assert.equal(localMap.has("vividworks.auth.session"), true);
    clearAuthSession();
    assert.equal(getAuthSession(), null);
    assert.equal(localMap.has("vividworks.auth.session"), false);
  });

  it("rejects invalid stored JSON", () => {
    sessionStorage.setItem("vividworks.auth.session", "{not-json");
    assert.equal(getAuthSession(), null);
  });
});
