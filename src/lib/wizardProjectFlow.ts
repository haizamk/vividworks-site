import { IdentityApiError } from "./identityApi.ts";
import { getProject, postProject, type ProjectCreatePayload } from "./projectApi.ts";
import {
  clearActiveProjectId,
  clearWizardGenerationIntent,
  mintWizardCreationRequestId,
  setActiveProjectId,
  setWizardAttemptProjectId,
  type WizardAttempt,
  writeWizardAttempt,
} from "./projectSession.ts";

function isStaleWizardProjectError(error: unknown): boolean {
  return (
    error instanceof IdentityApiError &&
    (error.httpStatus === 404 || error.httpStatus === 403)
  );
}

function dropWizardProjectId(attempt: WizardAttempt): WizardAttempt {
  if (attempt.projectId) {
    clearWizardGenerationIntent(attempt.projectId);
  }
  clearActiveProjectId();
  const next: WizardAttempt = {
    attemptId: attempt.attemptId,
    creationRequestId: attempt.creationRequestId,
    submitted: attempt.submitted,
  };
  writeWizardAttempt(next);
  return next;
}

function ensureAttemptCreationRequestId(attempt: WizardAttempt): WizardAttempt {
  if (attempt.creationRequestId) return attempt;
  const next = { ...attempt, creationRequestId: mintWizardCreationRequestId() };
  writeWizardAttempt(next);
  return next;
}

export type WizardProjectCreateInput = Omit<ProjectCreatePayload, "creation_request_id">;

/**
 * Resolves project id for the current wizard attempt: reuse attempt.projectId,
 * or idempotent POST /api/projects keyed by attempt.creationRequestId.
 */
export async function createOrResumeWizardProject(
  attempt: WizardAttempt,
  input: WizardProjectCreateInput,
): Promise<{ projectId: string; attempt: WizardAttempt }> {
  if (attempt.projectId) {
    try {
      await getProject(attempt.projectId);
      return { projectId: attempt.projectId, attempt };
    } catch (error) {
      if (!isStaleWizardProjectError(error)) throw error;
      attempt = dropWizardProjectId(attempt);
    }
  }

  const withKey = ensureAttemptCreationRequestId(attempt);
  const created = await postProject({
    ...input,
    creation_request_id: withKey.creationRequestId,
  });

  const next = setWizardAttemptProjectId(withKey, created.project_id);
  setActiveProjectId(created.project_id);
  return { projectId: created.project_id, attempt: next };
}