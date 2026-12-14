import { useEffect, useState } from "react";
import { IdentityApiError } from "../lib/identityApi.ts";
import { bodyHtmlForGrapesEditor } from "../lib/previewHtmlForEditor.ts";
import {
  fetchSelfContainedPreviewHtml,
  getGenerationGrapesDraft,
  postGenerationRender,
} from "../lib/projectApi.ts";

type EditorSourceState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; html: string; source: "draft" | "preview" }
  | { kind: "error"; message: string };

export function useGrapesEditorSource(generationId: string | null | undefined): EditorSourceState {
  const [state, setState] = useState<EditorSourceState>({ kind: "idle" });

  useEffect(() => {
    const id = generationId?.trim();
    if (!id) {
      setState({ kind: "idle" });
      return;
    }

    let cancelled = false;
    setState({ kind: "loading" });

    (async () => {
      try {
        const draft = await getGenerationGrapesDraft(id);
        if (draft?.html?.trim()) {
          const combined = draft.css?.trim()
            ? `<style>${draft.css}</style>${draft.html}`
            : draft.html;
          if (!cancelled) {
            setState({ kind: "ready", html: bodyHtmlForGrapesEditor(combined), source: "draft" });
          }
          return;
        }

        await postGenerationRender(id);
        const raw = await fetchSelfContainedPreviewHtml(id);
        const html = bodyHtmlForGrapesEditor(raw);
        if (!cancelled) {
          setState({ kind: "ready", html, source: "preview" });
        }
      } catch (caught) {
        if (cancelled) return;
        const message =
          caught instanceof IdentityApiError
            ? caught.message
            : "Gagal memuatkan kandungan editor.";
        setState({ kind: "error", message });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [generationId]);

  return state;
}