import { previewStudioPath } from "./projectApi.ts";
import { getActiveProjectId, setActiveProjectId } from "./projectSession.ts";

export function studioEditorPath(projectId?: string | null): string {
  const id = (projectId ?? getActiveProjectId())?.trim();
  if (!id) return "/studio/editor";
  return `/studio/editor?project=${encodeURIComponent(id)}`;
}

export function studioPreviewPathForGeneration(generationId: string): string {
  return previewStudioPath(generationId);
}

export function rememberStudioProject(projectId: string): void {
  setActiveProjectId(projectId);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("gosme:active-project-changed", { detail: projectId }));
  }
}