import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { rememberStudioProject } from "../lib/studioProjectRoutes.ts";
import { getActiveProjectId } from "../lib/projectSession.ts";

/**
 * Ensures /studio/editor has ?project= when we know the active project
 * (wizard, Laman Web Saya, or sessionStorage).
 */
export function useEnsureEditorProjectQuery(): string | null {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const fromUrl = searchParams.get("project");
  const active = getActiveProjectId();
  const resolved = fromUrl?.trim() || active;

  useEffect(() => {
    if (fromUrl?.trim()) {
      rememberStudioProject(fromUrl.trim());
      return;
    }
    if (active?.trim()) {
      navigate(`/studio/editor?project=${encodeURIComponent(active.trim())}`, { replace: true });
    }
  }, [active, fromUrl, navigate]);

  return resolved ?? null;
}