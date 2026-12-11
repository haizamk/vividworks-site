import { useCallback, useEffect, useState } from "react";
import { IdentityApiError } from "../lib/identityApi.ts";
import {
  generationStatusLabel,
  getGeneration,
  getProject,
  isGenerationInProgress,
  type GenerationSummary,
  type ProjectRecord,
} from "../lib/projectApi.ts";
import { getActiveProjectId } from "../lib/projectSession.ts";

type LoadState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; project: ProjectRecord; generation: GenerationSummary | null }
  | { kind: "error"; message: string };

export function useBackendProject(explicitProjectId?: string | null) {
  const [state, setState] = useState<LoadState>({ kind: "idle" });

  const projectId = explicitProjectId ?? getActiveProjectId();

  const refresh = useCallback(async () => {
    if (!projectId) {
      setState({ kind: "idle" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const project = await getProject(projectId);
      let generation = project.latest_generation;
      if (generation?.generation_id && isGenerationInProgress(generation.status)) {
        generation = await getGeneration(generation.generation_id);
      }
      setState({ kind: "ready", project, generation });
    } catch (error) {
      const message =
        error instanceof IdentityApiError
          ? error.message
          : "Gagal memuatkan projek daripada API.";
      setState({ kind: "error", message });
    }
  }, [projectId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (state.kind !== "ready" || !state.generation) return;
    if (!isGenerationInProgress(state.generation.status)) return;
    const handle = window.setInterval(() => {
      void refresh();
    }, 12_000);
    return () => window.clearInterval(handle);
  }, [refresh, state]);

  const statusLabel =
    state.kind === "ready" && state.generation
      ? generationStatusLabel(state.generation)
      : state.kind === "ready"
        ? "Tiada rekod penjanaan pada projek ini."
        : null;

  return { projectId, state, refresh, statusLabel };
}