import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

const storage = new Map();
globalThis.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
globalThis.window = { sessionStorage: globalThis.sessionStorage };
let uuidCounter = 0;
Object.defineProperty(globalThis, "crypto", {
  value: { randomUUID: () => `uuid-${++uuidCounter}` },
  configurable: true,
});

const {
  clearAllProjectSessionState,
  clearProjectPreferredSlug,
  createGenerationRequestId,
  ensureWizardAttempt,
  getActiveProjectId,
  getProjectPreferredSlug,
  markWizardAttemptSubmitted,
  mintWizardCreationRequestId,
  readWizardAttempt,
  readWizardGenerationIntent,
  setActiveProjectId,
  setProjectPreferredSlug,
  setWizardAttemptProjectId,
  startNewWizardAttempt,
  WIZARD_CREATION_REQUEST_ID_PATTERN,
  writeWizardGenerationIntent,
} = await import("../src/lib/projectSession.ts");

describe("wizard attempt lifecycle", () => {
  beforeEach(() => {
    storage.clear();
    uuidCounter = 0;
  });

  it("reuses in-progress attempt on reload (retry same submission)", () => {
    const first = ensureWizardAttempt();
    const withProject = setWizardAttemptProjectId(first, "vw_retry");
    assert.equal(ensureWizardAttempt().attemptId, withProject.attemptId);
    assert.equal(ensureWizardAttempt().projectId, "vw_retry");
  });

  it("starts a new attempt after previous submit (second independent project)", () => {
    const first = ensureWizardAttempt();
    const withProject = setWizardAttemptProjectId(first, "vw_one");
    markWizardAttemptSubmitted(withProject, "vw_one");
    const second = ensureWizardAttempt();
    assert.notEqual(second.attemptId, first.attemptId);
    assert.notEqual(second.creationRequestId, first.creationRequestId);
    assert.equal(second.projectId, undefined);
    assert.equal(second.submitted, false);
  });

  it("forceNew always creates a fresh attempt", () => {
    const first = ensureWizardAttempt();
    setWizardAttemptProjectId(first, "vw_old");
    const forced = ensureWizardAttempt({ forceNew: true });
    assert.notEqual(forced.attemptId, first.attemptId);
    assert.equal(readWizardAttempt()?.projectId, undefined);
  });

  it("recovers generation intent for project after reload", () => {
    writeWizardGenerationIntent({
      projectId: "vw_gen",
      requestId: "spa-req-1",
      generationId: "gen-abc",
    });
    const r1 = createGenerationRequestId("vw_gen");
    const r2 = createGenerationRequestId("vw_gen");
    assert.equal(r1, r2);
    assert.deepEqual(readWizardGenerationIntent("vw_gen"), {
      projectId: "vw_gen",
      requestId: "spa-req-1",
      generationId: "gen-abc",
    });
  });

  it("mintWizardCreationRequestId matches backend wpc-uuid format without crypto.randomUUID", () => {
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        getRandomValues: (buffer) => {
          for (let index = 0; index < buffer.length; index += 1) {
            buffer[index] = (index * 19 + 7) % 256;
          }
          return buffer;
        },
      },
    });
    const id = mintWizardCreationRequestId();
    assert.match(id, WIZARD_CREATION_REQUEST_ID_PATTERN);
    Object.defineProperty(globalThis, "crypto", {
      configurable: true,
      value: {
        randomUUID: () => `uuid-${++uuidCounter}`,
      },
    });
  });

  it("startNewWizardAttempt does not delete prior project generation intent", () => {
    writeWizardGenerationIntent({ projectId: "vw_keep", requestId: "spa-old", generationId: "gen-old" });
    startNewWizardAttempt();
    assert.deepEqual(readWizardGenerationIntent("vw_keep"), {
      projectId: "vw_keep",
      requestId: "spa-old",
      generationId: "gen-old",
    });
  });

  it("persists and clears per-project preferredSlug", () => {
    setProjectPreferredSlug("vw_proj_1", "  Freelance-Khairul  ");
    assert.equal(getProjectPreferredSlug("vw_proj_1"), "freelance-khairul");
    assert.equal(getProjectPreferredSlug("vw_other"), null);
    clearProjectPreferredSlug("vw_proj_1");
    assert.equal(getProjectPreferredSlug("vw_proj_1"), null);
  });

  it("clearAllProjectSessionState removes active project, attempt, generation intent, and preferredSlug", () => {
    setActiveProjectId("vw_clear");
    setWizardAttemptProjectId(ensureWizardAttempt(), "vw_clear");
    writeWizardGenerationIntent({ projectId: "vw_clear", requestId: "spa-clear", generationId: "gen-clear" });
    setProjectPreferredSlug("vw_clear", "kedai-ali");
    storage.set("unrelated.key", "keep-me");

    // Add length/key helpers on mock temporarily to mirror real Storage API
    const prevLength = globalThis.sessionStorage.length;
    const prevKey = globalThis.sessionStorage.key;
    Object.defineProperty(globalThis.sessionStorage, "length", {
      configurable: true,
      get: () => storage.size,
    });
    globalThis.sessionStorage.key = (index) => Array.from(storage.keys())[index] ?? null;

    try {
      clearAllProjectSessionState();
    } finally {
      if (prevLength === undefined) {
        delete globalThis.sessionStorage.length;
      }
      if (prevKey === undefined) {
        delete globalThis.sessionStorage.key;
      } else {
        globalThis.sessionStorage.key = prevKey;
      }
    }

    assert.equal(getActiveProjectId(), null);
    assert.equal(readWizardAttempt(), null);
    assert.equal(readWizardGenerationIntent("vw_clear"), null);
    assert.equal(getProjectPreferredSlug("vw_clear"), null);
    assert.equal(storage.get("unrelated.key"), "keep-me");
  });
});