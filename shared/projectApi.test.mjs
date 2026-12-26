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
const {
  fetchAuthoritativeGenerationSummary,
  generationStatusLabel,
  getProject,
  isGenerationInProgress,
  listProjects,
  postDesignGeneration,
  postProject,
  checkSubdomainAvailability,
} = await import("../src/lib/projectApi.ts");

describe("projectApi", () => {
  let originalFetch;

  beforeEach(() => {
    storage.clear();
    setAuthSession({ token: "token-1", email: "u@example.com", emailVerified: true });
    originalFetch = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    clearAuthSession();
  });

  it("postProject sends bearer token and parses 201", async () => {
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), "https://api.test.local/api/projects");
      assert.equal(init.method, "POST");
      assert.equal(init.headers.Authorization, "Bearer token-1");
      const body = JSON.parse(init.body);
      assert.equal(body.display_name, "Kedai");
      assert.equal(body.selected_template_id, "minimal-clean");
      assert.equal(body.creation_request_id, "wpc-00000000-0000-4000-8000-000000000001");
      return new Response(
        JSON.stringify({
          message: "Projek dicipta.",
          project_id: "vw_test",
          public_id: "uuid",
          display_name: "Kedai",
          selected_template_id: "minimal-clean",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await postProject({
      display_name: "Kedai",
      selected_template_id: "minimal-clean",
      creation_request_id: "wpc-00000000-0000-4000-8000-000000000001",
    });
    assert.equal(result.project_id, "vw_test");
  });

  it("postDesignGeneration preserves invoking status without fabricating completion", async () => {
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          received: true,
          applied: false,
          delivery_classification: "unknown",
          generation_id: "gen-1",
          request_id: "req-1",
          status: "invoking",
          attempt_status: "ambiguous",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );

    const result = await postDesignGeneration({
      project_id: "vw_test",
      request_id: "req-1",
      page_count: 1,
      package: "free",
      design_mode: "from_scratch",
      language: "ms",
      business: { name: "Kedai", category: "retail", description: "Ujian." },
    });

    assert.equal(result.status, "invoking");
    assert.equal(result.applied, false);
    assert.ok(isGenerationInProgress(result.status));
    assert.equal(
      generationStatusLabel({ status: result.status, has_sitespec: false }),
      "Reka bentuk laman web anda sedang dijana.",
    );
  });

  it("applied=true on POST cannot imply SiteSpec without GET has_sitespec", async () => {
    globalThis.fetch = async (url) => {
      if (String(url).includes("/api/ai/design-generations")) {
        return new Response(
          JSON.stringify({
            received: true,
            applied: true,
            status: "completed",
            generation_id: "gen-post",
            request_id: "req-post",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          generation_id: "gen-post",
          request_id: "req-post",
          status: "completed",
          attempt_status: null,
          has_sitespec: false,
          project_id: "vw_test",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const post = await postDesignGeneration({
      project_id: "vw_test",
      request_id: "req-post",
      page_count: 1,
      package: "free",
      design_mode: "from_scratch",
      language: "ms",
      business: { name: "Kedai", category: "retail", description: "Ujian." },
    });
    assert.equal(post.applied, true);

    const summary = await fetchAuthoritativeGenerationSummary("vw_test", {
      generationId: post.generation_id,
      postResult: post,
    });
    assert.equal(summary.has_sitespec, false);
    const label = generationStatusLabel(summary);
    assert.doesNotMatch(label, /SiteSpec tersedia/);
  });

  it("listProjects sends bearer token and parses paginated data", async () => {
    globalThis.fetch = async (url, init) => {
      assert.equal(String(url), "https://api.test.local/api/projects");
      assert.equal(init.headers.Authorization, "Bearer token-1");
      return new Response(
        JSON.stringify({
          data: [
            {
              project_id: "vw_a",
              public_id: "uuid-a",
              display_name: "A",
              selected_template_id: "minimal-clean",
              created_at: "2026-12-11T00:00:00+00:00",
              latest_generation: null,
            },
          ],
          meta: { current_page: 1, per_page: 20, total: 1, last_page: 1 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const result = await listProjects();
    assert.equal(result.data.length, 1);
    assert.equal(result.data[0].project_id, "vw_a");
    assert.equal(result.meta.total, 1);
  });

  it("listProjects passes page and per_page query params", async () => {
    globalThis.fetch = async (url) => {
      assert.equal(String(url), "https://api.test.local/api/projects?page=2&per_page=5");
      return new Response(
        JSON.stringify({
          data: [],
          meta: { current_page: 2, per_page: 5, total: 0, last_page: 1 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };
    await listProjects({ page: 2, perPage: 5 });
  });

  it("getProject clears session on 401", async () => {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ message: "Unauthenticated." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });

    await assert.rejects(() => getProject("vw_test"), (error) => error.httpStatus === 401);
    assert.equal(storage.get("vividworks.auth.session"), undefined);
  });

  it("checkSubdomainAvailability returns real available and taken states", async () => {
    globalThis.fetch = async (url) => {
      const target = String(url);
      assert.ok(target.includes("/api/subdomains/check?slug="));
      const slug = new URL(target).searchParams.get("slug");
      const taken = slug === "sudah-diguna";
      return new Response(
        JSON.stringify({
          slug,
          available: !taken,
          reason: taken ? "taken" : "available",
          message: taken
            ? "Subdomain ini telah digunakan. Sila pilih nama lain."
            : "Subdomain tersedia",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const okRes = await checkSubdomainAvailability("klinik-mesra-damai");
    assert.equal(okRes.available, true);
    assert.equal(okRes.reason, "available");

    const takenRes = await checkSubdomainAvailability("sudah-diguna");
    assert.equal(takenRes.available, false);
    assert.equal(takenRes.reason, "taken");
  });
});