import { postProject, type ProjectCreatePayload } from "./projectApi.ts";
import {
  mintWizardCreationRequestId,
  setActiveProjectId,
  setWizardAttemptProjectId,
  type WizardAttempt,
  writeWizardAttempt,
} from "./projectSession.ts";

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
    return { projectId: attempt.projectId, attempt };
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