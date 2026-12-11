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
const { IdentityApiError } = await import("../src/lib/identityApi.ts");
const { readWizardGenerationIntent, writeWizardGenerationIntent } = await import("../src/lib/projectSession.ts");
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

function projectResponse(latestGeneration) {
  return new Response(
    JSON.stringify({
      project_id: "vw_flow",
      public_id: "pub",
      display_name: "Test",
      selected_template_id: "minimal-clean",
      latest_generation: latestGeneration,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

describe("wizardGenerationFlow retry recovery", () => {
  let originalFetch;
  let postCalls;
  let getGenerationCalls;
  let getProjectCalls;

  beforeEach(() => {
    storage.clear();
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
    postCalls = 0;
    getGenerationCalls = 0;
    getProjectCalls = 0;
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

describe("wizardGenerationFlow identity validation", () => {
  let originalFetch;
  let postCalls;
  let getGenerationCalls;
  let getProjectCalls;

  beforeEach(() => {
    storage.clear();
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
    postCalls = 0;
    getGenerationCalls = 0;
    getProjectCalls = 0;

    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.includes("/api/ai/design-generations")) {
        postCalls += 1;
        return new Response(JSON.stringify({ received: false }), { status: 409 });
      }
      if (target.includes("/api/projects/")) {
        getProjectCalls += 1;
        return projectResponse(null);
      }
      if (target.includes("/api/generations/")) {
        getGenerationCalls += 1;
        return new Response("{}", { status: 200 });
      }
      throw new Error(`unexpected fetch ${target}`);
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
  });

  it("identity_conflict + matching request_id accepts and persists generation ID", async () => {
    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.includes("/api/projects/")) {
        getProjectCalls += 1;
        return projectResponse({
          generation_id: "gen-match",
          request_id: "spa-req-flow",
          status: "invoking",
          attempt_status: null,
          has_sitespec: false,
        });
      }
      if (target.includes("/api/generations/gen-match")) {
        getGenerationCalls += 1;
        return new Response(
          JSON.stringify({
            generation_id: "gen-match",
            request_id: "spa-req-flow",
            status: "invoking",
            attempt_status: null,
            has_sitespec: false,
            project_id: "vw_flow",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected ${target}`);
    };

    const summary = await completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
      received: false,
      error_code: "identity_conflict",
      message: "duplicate",
    });

    assert.equal(summary.generation_id, "gen-match");
    assert.equal(getProjectCalls, 1);
    assert.equal(getGenerationCalls, 1);
    assert.deepEqual(readWizardGenerationIntent("vw_flow"), {
      projectId: "vw_flow",
      requestId: "spa-req-flow",
      generationId: "gen-match",
    });
  });

  it("identity_conflict + mismatched request_id rejects recovery", async () => {
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/projects/")) {
        getProjectCalls += 1;
        return projectResponse({
          generation_id: "gen-other",
          request_id: "spa-other-req",
          status: "invoking",
          attempt_status: null,
          has_sitespec: false,
        });
      }
      throw new Error("GET generation should not run");
    };

    await assert.rejects(
      () =>
        completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
          received: false,
          error_code: "identity_conflict",
        }),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(getProjectCalls, 1);
    assert.equal(getGenerationCalls, 0);
    assert.equal(readWizardGenerationIntent("vw_flow"), null);
  });

  it("identity_conflict + no latest generation rejects recovery clearly", async () => {
    await assert.rejects(
      () =>
        completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
          received: false,
          error_code: "identity_conflict",
        }),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(getProjectCalls, 1);
    assert.equal(getGenerationCalls, 0);
    assert.equal(readWizardGenerationIntent("vw_flow"), null);
  });

  it("existing intent with mismatched request_id rejects without reuse or POST", async () => {
    writeWizardGenerationIntent({
      projectId: "vw_flow",
      requestId: "spa-old-req",
      generationId: "gen-stale",
    });

    await assert.rejects(
      () => startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(postCalls, 0);
    assert.equal(getGenerationCalls, 0);
    assert.deepEqual(readWizardGenerationIntent("vw_flow")?.generationId, "gen-stale");
    assert.equal(readWizardGenerationIntent("vw_flow")?.requestId, "spa-old-req");
  });

  it("existing intent with mismatched project ID rejects without reuse or POST", async () => {
    storage.set(
      "vividworks.project.vw_flow.generationIntent",
      JSON.stringify({
        projectId: "vw_other",
        requestId: "spa-req-flow",
        generationId: "gen-wrong-project",
      }),
    );

    await assert.rejects(
      () => startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(postCalls, 0);
    assert.equal(getGenerationCalls, 0);
    const raw = JSON.parse(storage.get("vividworks.project.vw_flow.generationIntent"));
    assert.equal(raw.projectId, "vw_other");
    assert.equal(raw.generationId, "gen-wrong-project");
  });

  it("mismatched requestId with empty generationId rejects without POST or GET", async () => {
    storage.set(
      "vividworks.project.vw_flow.generationIntent",
      JSON.stringify({
        projectId: "vw_flow",
        requestId: "spa-old-req",
        generationId: "",
      }),
    );

    await assert.rejects(
      () => startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(postCalls, 0);
    assert.equal(getGenerationCalls, 0);
    const raw = JSON.parse(storage.get("vividworks.project.vw_flow.generationIntent"));
    assert.equal(raw.requestId, "spa-old-req");
    assert.equal(raw.generationId, "");
  });

  it("mismatched projectId with empty generationId rejects without POST or GET", async () => {
    storage.set(
      "vividworks.project.vw_flow.generationIntent",
      JSON.stringify({
        projectId: "vw_other",
        requestId: "spa-req-flow",
        generationId: "",
      }),
    );

    await assert.rejects(
      () => startOrResumeDesignGeneration("vw_flow", "spa-req-flow", PAYLOAD),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );
    assert.equal(postCalls, 0);
    assert.equal(getGenerationCalls, 0);
    const raw = JSON.parse(storage.get("vividworks.project.vw_flow.generationIntent"));
    assert.equal(raw.projectId, "vw_other");
  });

  it("matching project/request with empty generationId allows POST", async () => {
    storage.set(
      "vividworks.project.vw_flow.generationIntent",
      JSON.stringify({
        projectId: "vw_flow",
        requestId: "spa-req-flow",
        generationId: "",
      }),
    );

    globalThis.fetch = async (url) => {
      const target = String(url);
      if (target.includes("/api/ai/design-generations")) {
        postCalls += 1;
        return new Response(
          JSON.stringify({
            received: true,
            generation_id: "gen-after-empty-intent",
            request_id: "spa-req-flow",
            status: "invoking",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          generation_id: "gen-after-empty-intent",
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
    assert.equal(getGenerationCalls, 0);
    assert.equal(summary.generation_id, "gen-after-empty-intent");
  });
});

describe("wizardGenerationFlow POST response request_id", () => {
  let originalFetch;
  let getGenerationCalls;

  beforeEach(() => {
    storage.clear();
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
    getGenerationCalls = 0;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
  });

  it("POST response with matching request_id persists and GETs", async () => {
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/generations/gen-req-ok")) {
        getGenerationCalls += 1;
        return new Response(
          JSON.stringify({
            generation_id: "gen-req-ok",
            request_id: "spa-req-flow",
            status: "invoking",
            attempt_status: null,
            has_sitespec: false,
            project_id: "vw_flow",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected ${url}`);
    };

    const summary = await completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
      received: true,
      generation_id: "gen-req-ok",
      request_id: "spa-req-flow",
      status: "invoking",
    });

    assert.equal(summary.generation_id, "gen-req-ok");
    assert.equal(getGenerationCalls, 1);
    assert.equal(readWizardGenerationIntent("vw_flow")?.generationId, "gen-req-ok");
  });

  it("POST response with mismatched request_id returns 409 without persistence or GET", async () => {
    globalThis.fetch = async () => {
      getGenerationCalls += 1;
      throw new Error("GET must not run");
    };

    await assert.rejects(
      () =>
        completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
          received: true,
          generation_id: "gen-bad-req",
          request_id: "spa-other-req",
          status: "invoking",
        }),
      (error) => error instanceof IdentityApiError && error.httpStatus === 409,
    );

    assert.equal(getGenerationCalls, 0);
    assert.equal(readWizardGenerationIntent("vw_flow"), null);
  });

  it("POST response without request_id retains existing behavior", async () => {
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/generations/gen-no-req-field")) {
        getGenerationCalls += 1;
        return new Response(
          JSON.stringify({
            generation_id: "gen-no-req-field",
            request_id: "spa-req-flow",
            status: "invoking",
            attempt_status: null,
            has_sitespec: false,
            project_id: "vw_flow",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected ${url}`);
    };

    const summary = await completeDesignGenerationAfterPost("vw_flow", "spa-req-flow", {
      received: true,
      generation_id: "gen-no-req-field",
      status: "invoking",
    });

    assert.equal(summary.generation_id, "gen-no-req-field");
    assert.equal(getGenerationCalls, 1);
    assert.equal(readWizardGenerationIntent("vw_flow")?.generationId, "gen-no-req-field");
  });
});