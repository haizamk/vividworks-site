import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = { sessionStorage: globalThis.sessionStorage };

let uuidCounter = 0;
Object.defineProperty(globalThis, "crypto", {
  value: { randomUUID: () => `00000000-0000-4000-8000-${String(++uuidCounter).padStart(12, "0")}` },
  configurable: true,
});

process.env.VITE_LARAVEL_API_URL = "https://api.test.local";

const { clearAuthSession, setAuthSession } = await import("../src/lib/authSession.ts");
const {
  createGenerationRequestId,
  ensureWizardAttempt,
  markWizardAttemptSubmitted,
  readWizardAttempt,
  setWizardAttemptProjectId,
  startNewWizardAttempt,
} = await import("../src/lib/projectSession.ts");
const { createOrResumeWizardProject } = await import("../src/lib/wizardProjectFlow.ts");
const { startOrResumeDesignGeneration } = await import("../src/lib/wizardGenerationFlow.ts");

describe("wizard project creation idempotency", () => {
  let originalFetch;
  const projectPosts = [];

  beforeEach(() => {
    storage.clear();
    uuidCounter = 0;
    projectPosts.length = 0;
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
  });

  it("repeated createOrResumeWizardProject sends the same creation_request_id", async () => {
    const attempt = startNewWizardAttempt();
    const storedKey = readWizardAttempt()?.creationRequestId;
    assert.ok(storedKey?.startsWith("wpc-"));

    globalThis.fetch = async (url, init) => {
      if (String(url).endsWith("/api/projects")) {
        const body = JSON.parse(init.body);
        projectPosts.push(body);
        const status = projectPosts.length === 1 ? 201 : 200;
        return new Response(
          JSON.stringify({
            message: status === 201 ? "Projek dicipta." : "Projek sedia wujud untuk kunci penciptaan ini.",
            project_id: "vw_same",
            public_id: "uuid-1",
            display_name: body.display_name,
            selected_template_id: body.selected_template_id,
          }),
          { status, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    };

    const first = await createOrResumeWizardProject(attempt, {
      display_name: "Kedai",
      selected_template_id: "minimal-clean",
    });
    assert.equal(first.projectId, "vw_same");

    const retryAttempt = { ...attempt, projectId: undefined };
    const second = await createOrResumeWizardProject(retryAttempt, {
      display_name: "Kedai",
      selected_template_id: "minimal-clean",
    });
    assert.equal(second.projectId, "vw_same");
    assert.equal(projectPosts.length, 2);
    assert.equal(projectPosts[0].creation_request_id, storedKey);
    assert.equal(projectPosts[1].creation_request_id, storedKey);
  });

  it("retry after ambiguous network failure reuses creation key and resolves project", async () => {
    const attempt = startNewWizardAttempt();
    const key = readWizardAttempt()?.creationRequestId;
    let calls = 0;

    globalThis.fetch = async (url, init) => {
      if (!String(url).endsWith("/api/projects")) throw new Error("unexpected");
      calls += 1;
      const body = JSON.parse(init.body);
      assert.equal(body.creation_request_id, key);
      if (calls === 1) {
        throw new TypeError("Failed to fetch");
      }
      return new Response(
        JSON.stringify({
          message: "Projek sedia wujud untuk kunci penciptaan ini.",
          project_id: "vw_recovered",
          public_id: "uuid-2",
          display_name: body.display_name,
          selected_template_id: body.selected_template_id,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    await assert.rejects(() =>
      createOrResumeWizardProject(attempt, {
        display_name: "Kedai",
        selected_template_id: "minimal-clean",
      }),
    );

    const again = await createOrResumeWizardProject(attempt, {
      display_name: "Kedai",
      selected_template_id: "minimal-clean",
    });
    assert.equal(again.projectId, "vw_recovered");
    assert.equal(calls, 2);
    assert.equal(readWizardAttempt()?.projectId, "vw_recovered");
  });

  it("drops stale attempt.projectId when GET project returns 404", async () => {
    const attempt = startNewWizardAttempt();
    const withProject = setWizardAttemptProjectId(attempt, "vw_deleted");
    let getCalls = 0;

    globalThis.fetch = async (url, init) => {
      const target = String(url);
      if (target.includes("/api/projects/vw_deleted") && (!init || !init.method || init.method === "GET")) {
        getCalls += 1;
        return new Response(JSON.stringify({ message: "Not found." }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (target.endsWith("/api/projects") && init?.method === "POST") {
        const body = JSON.parse(init.body);
        return new Response(
          JSON.stringify({
            message: "Projek dicipta.",
            project_id: "vw_fresh",
            public_id: "uuid-fresh",
            display_name: body.display_name,
            selected_template_id: body.selected_template_id,
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(`unexpected fetch ${url}`);
    };

    const result = await createOrResumeWizardProject(withProject, {
      display_name: "Kedai",
      selected_template_id: "minimal-clean",
    });
    assert.equal(getCalls, 1);
    assert.equal(result.projectId, "vw_fresh");
    assert.equal(readWizardAttempt()?.projectId, "vw_fresh");
  });

  it("new wizard attempt uses a new creation_request_id", async () => {
    const first = startNewWizardAttempt();
    const keyA = first.creationRequestId;
    markWizardAttemptSubmitted(setWizardAttemptProjectId(first, "vw_done"), "vw_done");
    const second = ensureWizardAttempt();
    assert.notEqual(second.creationRequestId, keyA);
    assert.notEqual(second.attemptId, first.attemptId);
  });

  it("does not regress generation request_id stability", async () => {
    const req1 = createGenerationRequestId("vw_gen");
    const req2 = createGenerationRequestId("vw_gen");
    assert.equal(req1, req2);

    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/ai/design-generations")) {
        return new Response(
          JSON.stringify({
            received: true,
            generation_id: "gen-1",
            request_id: req1,
            status: "invoking",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (String(url).includes("/api/generations/")) {
        return new Response(
          JSON.stringify({
            generation_id: "gen-1",
            request_id: req1,
            status: "invoking",
            attempt_status: null,
            has_sitespec: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      throw new Error(url);
    };

    const summary = await startOrResumeDesignGeneration("vw_gen", req1, {
      project_id: "vw_gen",
      request_id: req1,
      page_count: 1,
      package: "free",
      design_mode: "from_scratch",
      language: "ms",
      business: { name: "Kedai", category: "retail", description: "Ujian." },
    });
    assert.equal(summary?.status, "invoking");
  });
});