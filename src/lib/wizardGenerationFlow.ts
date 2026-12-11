import {
  fetchAuthoritativeGenerationSummary,
  getProject,
  postDesignGeneration,
  type DesignGenerationPayload,
  type DesignGenerationResult,
  type GenerationSummary,
} from "./projectApi.ts";
import { IdentityApiError } from "./identityApi.ts";
import { readWizardGenerationIntent, writeWizardGenerationIntent } from "./projectSession.ts";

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

/**
 * Resume an in-flight generation or POST once, persisting generation_id before summary GET.
 */
export async function startOrResumeDesignGeneration(
  projectId: string,
  requestId: string,
  payload: DesignGenerationPayload,
): Promise<GenerationSummary & { project_id: string }> {
  const existingIntent = readWizardGenerationIntent(projectId);
  const existingGenerationId = existingIntent?.generationId;

  if (existingGenerationId) {
    return fetchAuthoritativeGenerationSummary(projectId, { generationId: existingGenerationId });
  }

  const result = await postDesignGeneration(payload);
  return completeDesignGenerationAfterPost(projectId, requestId, result);
}

export async function completeDesignGenerationAfterPost(
  projectId: string,
  requestId: string,
  result: DesignGenerationResult,
): Promise<GenerationSummary & { project_id: string }> {
  if (!result.received && result.error_code !== "identity_conflict") {
    throw new IdentityApiError(result.message ?? "Penjanaan tidak diterima.", result.errors ?? {}, 422);
  }

  let generationId = persistGenerationIntentIfPresent(projectId, requestId, result.generation_id);

  if (!generationId && result.error_code === "identity_conflict") {
    const project = await getProject(projectId);
    generationId = persistGenerationIntentIfPresent(
      projectId,
      requestId,
      project.latest_generation?.generation_id,
    );
  }

  return fetchAuthoritativeGenerationSummary(projectId, {
    generationId,
    postResult: result,
  });
}