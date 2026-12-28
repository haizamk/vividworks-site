const ACTIVE_PROJECT_KEY = "vividworks.project.activeId";
const WIZARD_ATTEMPT_KEY = "vividworks.wizard.attempt";

export type WizardGenerationIntent = {
  projectId: string;
  requestId: string;
  generationId?: string;
};

export type WizardAttempt = {
  attemptId: string;
  /** Stable idempotency key for POST /api/projects (distinct from generation request_id). */
  creationRequestId: string;
  projectId?: string;
  /** True after a successful submit navigated to editor; next wizard entry starts a new attempt unless ?resume=1 */
  submitted: boolean;
};

/** Matches Laravel StoreProjectController creation_request_id validation. */
export const WIZARD_CREATION_REQUEST_ID_PATTERN =
  /^wpc-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function mintWizardCreationRequestId(): string {
  return `wpc-${generateUuidV4()}`;
}

function wizardGenerationKey(projectId: string): string {
  return `vividworks.project.${projectId}.generationIntent`;
}

function projectPreferredSlugKey(projectId: string): string {
  return `vividworks.project.${projectId}.preferredSlug`;
}

export function setProjectPreferredSlug(projectId: string, slug: string): void {
  if (typeof window === "undefined") return;
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return;
  window.sessionStorage.setItem(projectPreferredSlugKey(projectId), normalized);
}

export function getProjectPreferredSlug(projectId: string): string | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(projectPreferredSlugKey(projectId));
  const normalized = raw?.trim().toLowerCase() ?? "";
  return normalized.length > 0 ? normalized : null;
}

export function clearProjectPreferredSlug(projectId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(projectPreferredSlugKey(projectId));
}

export function clearAllProjectSessionState(): void {
  if (typeof window === "undefined") return;
  const store = window.sessionStorage;
  store.removeItem(ACTIVE_PROJECT_KEY);
  store.removeItem(WIZARD_ATTEMPT_KEY);

  const keysToRemove: string[] = [];
  if (typeof store.length === "number" && typeof store.key === "function") {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i);
      if (key && key.startsWith("vividworks.project.")) {
        keysToRemove.push(key);
      }
    }
  } else {
    for (const key of Object.keys(store)) {
      if (key.startsWith("vividworks.project.")) {
        keysToRemove.push(key);
      }
    }
  }
  for (const key of keysToRemove) {
    store.removeItem(key);
  }
}

export function setActiveProjectId(projectId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
}

export function clearActiveProjectId(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(ACTIVE_PROJECT_KEY);
}

export function clearWizardGenerationIntent(projectId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(wizardGenerationKey(projectId));
}

export function getActiveProjectId(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(ACTIVE_PROJECT_KEY);
}

export function readWizardAttempt(): WizardAttempt | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(WIZARD_ATTEMPT_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WizardAttempt;
    if (typeof parsed.attemptId !== "string" || typeof parsed.submitted !== "boolean") return null;
    if (typeof parsed.creationRequestId !== "string" || parsed.creationRequestId.length === 0) {
      if (parsed.submitted) {
        return { ...parsed, creationRequestId: `wpc-legacy-${parsed.attemptId}` };
      }
      const backfilled = { ...parsed, creationRequestId: mintWizardCreationRequestId() };
      writeWizardAttempt(backfilled);
      return backfilled;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeWizardAttempt(attempt: WizardAttempt): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(WIZARD_ATTEMPT_KEY, JSON.stringify(attempt));
}

export function startNewWizardAttempt(): WizardAttempt {
  const previous = readWizardAttempt();
  if (previous?.projectId) {
    clearWizardGenerationIntent(previous.projectId);
  }
  clearActiveProjectId();
  const attemptId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `attempt-${Date.now()}`;
  const attempt: WizardAttempt = {
    attemptId,
    creationRequestId: mintWizardCreationRequestId(),
    submitted: false,
  };
  writeWizardAttempt(attempt);
  return attempt;
}

/**
 * Resume an in-progress wizard attempt, or start a new one when the previous run finished.
 */
export function ensureWizardAttempt(options: { forceNew?: boolean; resume?: boolean } = {}): WizardAttempt {
  const existing = readWizardAttempt();
  if (options.forceNew) {
    return startNewWizardAttempt();
  }
  if (options.resume && existing && !existing.submitted) {
    return existing;
  }
  if (existing && !existing.submitted) {
    return existing;
  }
  if (existing?.submitted) {
    return startNewWizardAttempt();
  }
  if (existing) {
    return existing;
  }
  return startNewWizardAttempt();
}

export function setWizardAttemptProjectId(attempt: WizardAttempt, projectId: string): WizardAttempt {
  const next = { ...attempt, projectId };
  writeWizardAttempt(next);
  return next;
}

export function markWizardAttemptSubmitted(attempt: WizardAttempt, projectId: string): void {
  writeWizardAttempt({ ...attempt, projectId, submitted: true });
}

export function readWizardGenerationIntent(projectId: string): WizardGenerationIntent | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(wizardGenerationKey(projectId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WizardGenerationIntent;
    if (parsed.projectId !== projectId || typeof parsed.requestId !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeWizardGenerationIntent(intent: WizardGenerationIntent): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(wizardGenerationKey(intent.projectId), JSON.stringify(intent));
}

export function createGenerationRequestId(projectId: string): string {
  const existing = readWizardGenerationIntent(projectId);
  if (existing?.requestId) return existing.requestId;
  const requestId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? `spa-${crypto.randomUUID()}`
      : `spa-${projectId}-${Date.now()}`;
  writeWizardGenerationIntent({ projectId, requestId });
  return requestId;
}