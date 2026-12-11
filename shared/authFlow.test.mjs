import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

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

process.env.VITE_LARAVEL_API_URL = "https://api.test.local";

const { clearAuthSession, getAuthSession } = await import("../src/lib/authSession.ts");
const { completeLoginNavigation } = await import("../src/lib/authFlow.ts");

function mockNavigate() {
  const calls = [];
  const navigate = (to, options) => {
    calls.push({ to, options });
  };
  return { navigate, calls };
}

describe("completeLoginNavigation", () => {
  /** @type {typeof globalThis.fetch} */
  let originalFetch;

  beforeEach(() => {
    storage.clear();
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("persists unverified session and navigates to verify-email without onboarding", async () => {
    let fetchCalled = false;
    globalThis.fetch = async () => {
      fetchCalled = true;
      throw new Error("onboarding should not be called");
    };

    const { navigate, calls } = mockNavigate();
    await completeLoginNavigation(navigate, "user@example.com", "token-a", false);

    assert.equal(fetchCalled, false);
    assert.equal(getAuthSession()?.emailVerified, false);
    assert.equal(getAuthSession()?.token, "token-a");
    assert.deepEqual(calls, [{ to: "/verify-email", options: { replace: true } }]);
  });

  it("persists session only after successful onboarding", async () => {
    globalThis.fetch = async (url, init) => {
      assert.match(String(url), /\/api\/onboarding$/);
      assert.equal(init?.method, "POST");
      assert.equal(init?.headers?.Authorization, "Bearer token-verified");
      assert.equal(getAuthSession(), null);
      return new Response(JSON.stringify({ message: "Onboarding berjaya." }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    };

    const { navigate, calls } = mockNavigate();
    await completeLoginNavigation(navigate, "verified@example.com", "token-verified", true);

    assert.equal(getAuthSession()?.emailVerified, true);
    assert.equal(getAuthSession()?.token, "token-verified");
    assert.deepEqual(calls, [{ to: "/studio", options: { replace: true } }]);
  });

  it("navigates to sanitized return path after onboarding", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Onboarding berjaya." }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });

    const { navigate, calls } = mockNavigate();
    await completeLoginNavigation(
      navigate,
      "verified@example.com",
      "token-verified",
      true,
      "/wizard?template=minimal-clean",
    );

    assert.deepEqual(calls, [{ to: "/wizard?template=minimal-clean", options: { replace: true } }]);
  });

  it("does not persist session when onboarding fails with server error", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Ralat pelayan." }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });

    const { navigate, calls } = mockNavigate();
    await assert.rejects(
      () => completeLoginNavigation(navigate, "verified@example.com", "token-fail", true),
      (error) => error.name === "IdentityApiError",
    );

    assert.equal(getAuthSession(), null);
    assert.equal(calls.length, 0);
  });

  it("clears session and navigates to verify-email on onboarding 403", async () => {
    setAuthSessionViaStorage({
      token: "stale",
      email: "old@example.com",
      emailVerified: true,
    });

    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Forbidden" }), {
        status: 403,
        headers: { "Content-Type": "application/json" },
      });

    const { navigate, calls } = mockNavigate();
    await completeLoginNavigation(navigate, "verified@example.com", "token-403", true);

    assert.equal(getAuthSession(), null);
    assert.deepEqual(calls, [{ to: "/verify-email", options: { replace: true } }]);
  });

  it("does not persist session on network failure during onboarding", async () => {
    globalThis.fetch = async () => {
      throw new TypeError("Failed to fetch");
    };

    const { navigate } = mockNavigate();
    await assert.rejects(() =>
      completeLoginNavigation(navigate, "verified@example.com", "token-net", true),
    );
    assert.equal(getAuthSession(), null);
  });
});

function setAuthSessionViaStorage(session) {
  sessionStorage.setItem("vividworks.auth.session", JSON.stringify(session));
}

describe("logout session clearing (regression)", () => {
  beforeEach(() => storage.clear());

  it("clearAuthSession removes persisted state", () => {
    setAuthSessionViaStorage({
      token: "logout-token",
      email: "user@example.com",
      emailVerified: true,
    });
    clearAuthSession();
    assert.equal(getAuthSession(), null);
  });
});