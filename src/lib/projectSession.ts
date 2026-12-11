const ACTIVE_PROJECT_KEY = "vividworks.project.activeId";
const WIZARD_ATTEMPT_KEY = "vividworks.wizard.attempt";

export type WizardGenerationIntent = {
  projectId: string;
  requestId: string;
  generationId?: string;
};

export type WizardAttempt = {
  attemptId: string;
  projectId?: string;
  /** True after a successful submit navigated to editor; next wizard entry starts a new attempt unless ?resume=1 */
  submitted: boolean;
};

function wizardGenerationKey(projectId: string): string {
  return `vividworks.project.${projectId}.generationIntent`;
}

export function setActiveProjectId(projectId: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(ACTIVE_PROJECT_KEY, projectId);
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
  const attemptId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `attempt-${Date.now()}`;
  const attempt: WizardAttempt = { attemptId, submitted: false };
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