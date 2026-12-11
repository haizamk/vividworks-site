import {
  fetchAuthoritativeGenerationSummary,
  getProject,
  postDesignGeneration,
  type DesignGenerationPayload,
  type DesignGenerationResult,
  type GenerationSummary,
} from "./projectApi.ts";
import { IdentityApiError } from "./identityApi.ts";
import { writeWizardGenerationIntent, type WizardGenerationIntent } from "./projectSession.ts";

function generationIdentityConflict(message: string): IdentityApiError {
  return new IdentityApiError(message, {}, 409);
}

function persistGenerationIntentIfPresent(
  projectId: string,
  requestId: string,
  generationId: string | undefined,
): string | undefined {
  const id = typeof generationId === "string" ? generationId.trim() : "";
  if (!id) return undefined;
  writeWizardGenerationIntent({ projectId, requestId, generationId: id });
  return id;
}

function readStoredIntentRaw(projectId: string): WizardGenerationIntent | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(`vividworks.project.${projectId}.generationIntent`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as WizardGenerationIntent;
  } catch {
    return null;
  }
}

/**
 * Validates stored intent against the current project/request before reuse.
 */
function resolveReusableGenerationId(projectId: string, requestId: string): string | undefined {
  const stored = readStoredIntentRaw(projectId);
  if (!stored) {
    return undefined;
  }
  if (stored.projectId !== projectId) {
    throw generationIdentityConflict(
      "Intent penjanaan tidak sepadan dengan projek semasa. Penjanaan tidak disambung semula.",
    );
  }
  if (stored.requestId !== requestId) {
    throw generationIdentityConflict(
      "Penjanaan sedia ada tidak sepadan dengan request_id semasa. Gunakan request_id yang sama atau mulakan percubaan baharu.",
    );
  }
  if (!stored.generationId?.trim()) {
    return undefined;
  }
  return stored.generationId.trim();
}

function recoverGenerationIdFromProjectConflict(
  projectId: string,
  requestId: string,
): Promise<string> {
  return getProject(projectId).then((project) => {
    const latest = project.latest_generation;
    if (!latest) {
      throw generationIdentityConflict(
        "Konflik identiti: tiada penjanaan terkini pada projek untuk request_id ini.",
      );
    }
    if (latest.request_id !== requestId) {
      throw generationIdentityConflict(
        "Konflik identiti: penjanaan terkini projek menggunakan request_id lain. Penjanaan tidak disambung semula.",
      );
    }
    const generationId = persistGenerationIntentIfPresent(projectId, requestId, latest.generation_id);
    if (!generationId) {
      throw generationIdentityConflict(
        "Konflik identiti: penjanaan terkini tidak mempunyai generation_id yang sah.",
      );
    }
    return generationId;
  });
}

/**
 * Resume an in-flight generation or POST once, persisting generation_id before summary GET.
 */
export async function startOrResumeDesignGeneration(
  projectId: string,
  requestId: string,
  payload: DesignGenerationPayload,
): Promise<GenerationSummary & { project_id: string }> {
  const reusableGenerationId = resolveReusableGenerationId(projectId, requestId);

  if (reusableGenerationId) {
    return fetchAuthoritativeGenerationSummary(projectId, { generationId: reusableGenerationId });
  }

  const result = await postDesignGeneration(payload);
  return completeDesignGenerationAfterPost(projectId, requestId, result);
}

function assertPostResponseRequestId(result: DesignGenerationResult, requestId: string): void {
  if (result.request_id === undefined || result.request_id === null) {
    return;
  }
  if (result.request_id !== requestId) {
    throw generationIdentityConflict(
      "Respons penjanaan menggunakan request_id lain. generation_id tidak disimpan.",
    );
  }
}

export async function completeDesignGenerationAfterPost(
  projectId: string,
  requestId: string,
  result: DesignGenerationResult,
): Promise<GenerationSummary & { project_id: string }> {
  if (!result.received && result.error_code !== "identity_conflict") {
    throw new IdentityApiError(result.message ?? "Penjanaan tidak diterima.", result.errors ?? {}, 422);
  }

  assertPostResponseRequestId(result, requestId);

  let generationId = persistGenerationIntentIfPresent(projectId, requestId, result.generation_id);

  if (!generationId && result.error_code === "identity_conflict") {
    generationId = await recoverGenerationIdFromProjectConflict(projectId, requestId);
  }

  if (!generationId) {
    throw generationIdentityConflict(
      "Penjanaan tidak dapat dipadankan dengan request_id semasa. Tiada generation_id yang disahkan.",
    );
  }

  return fetchAuthoritativeGenerationSummary(projectId, {
    generationId,
    postResult: result,
  });
}