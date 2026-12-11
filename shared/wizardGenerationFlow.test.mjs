import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = { sessionStorage: globalThis.sessionStorage };

process.env.VITE_LARAVEL_API_URL = "https://api.test.local";

const { clearAuthSession, setAuthSession } = await import("../src/lib/authSession.ts");
const { readWizardGenerationIntent } = await import("../src/lib/projectSession.ts");
const {
  completeDesignGenerationAfterPost,
  startOrResumeDesignGeneration,
} = await import("../src/lib/wizardGenerationFlow.ts");

const PAYLOAD = {
  project_id: "vw_flow",
  request_id: "spa-req-flow",
  page_count: 1,
  package: "free",
  design_mode: "from_scratch",
  language: "ms",
  business: { name: "Kedai", category: "retail", description: "Ujian." },
};

describe("wizardGenerationFlow retry recovery", () => {
  let originalFetch;
  let postCalls;

  beforeEach(() => {
    storage.clear();
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
    postCalls = 0;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
  });

  it("persists generation_id before GET and retries without second POST when GET fails first", async () => {
    let getCalls = 0;

    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.includes("/api/ai/design-generations")) {
        postCalls += 1;
        assert.equal(init?.method, "POST");
        return new Response(
          JSON.stringify({
            received: true,
            generation_id: "gen-persist-1",
            request_id: "spa-req-flow",
            status: "invoking",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.includes("/api/generations/gen-persist-1")) {
        getCalls += 1;
        if (getCalls === 1) {
          throw new TypeError("Failed to fetch");
        }
        return new Response(
          JSON.stringify({
            generation_id: "gen-persist-1",
            request_id: "spa-req-flow",
            status: "invoking",
            attempt_status: "ambiguous",
            has_sitespec: false,
            project_id: "vw_flow",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected fetch ${target}`);
    };

    await assert.rejects(
      () =>
        completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
          received: true,
          generation_id: "gen-persist-1",
          request_id: "spa-req-flow",
          status: "invoking",
        }),
      (error) => error instanceof TypeError,
    );

    assert.equal(postCalls, 0);
    assert.deepEqual(readWizardGenerationIntent("vw_flow"), {
      projectId: "vw_flow",
      requestId: "spa-req-flow",
      generationId: "gen-persist-1",
    });

    const failedGetCalls = getCalls;
    const summary = await startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD);
    assert.equal(postCalls, 0);
    assert.equal(getCalls, failedGetCalls + 1);
    assert.equal(summary.generation_id, "gen-persist-1");
    assert.equal(summary.has_sitespec, false);
  });

  it("POST once then persist before GET on full start path", async () => {
    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.includes("/api/ai/design-generations")) {
        postCalls += 1;
        return new Response(
          JSON.stringify({
            received: true,
            generation_id: "gen-persist-2",
            request_id: "spa-req-flow",
            status: "invoking",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          generation_id: "gen-persist-2",
          request_id: "spa-req-flow",
          status: "invoking",
          attempt_status: null,
          has_sitespec: false,
          project_id: "vw_flow",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const summary = await startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD);
    assert.equal(postCalls, 1);
    assert.equal(summary.generation_id, "gen-persist-2");
    assert.deepEqual(readWizardGenerationIntent("vw_flow")?.generationId, "gen-persist-2");
  });
});