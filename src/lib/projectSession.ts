const ACTIVE_PROJECT_KEY = "vividworks.project.activeId";

type WizardGenerationIntent = {
  projectId: string;
  requestId: string;
  generationId?: string;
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
  const requestId = typeof crypto !== "undefined" && crypto.randomUUID
    ? `spa-${crypto.randomUUID()}`
    : `spa-${projectId}-${Date.now()}`;
  writeWizardGenerationIntent({ projectId, requestId });
  return requestId;
}