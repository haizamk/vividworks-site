import { useEffect, useState } from "react";
import { IdentityApiError } from "../lib/identityApi.ts";
import { adaptSiteCssForGrapesCanvas, parseHtmlForGrapesEditor } from "../lib/previewHtmlForEditor.ts";
import {
  fetchSelfContainedPreviewHtml,
  getGenerationGrapesDraft,
  postGenerationRender,
} from "../lib/projectApi.ts";

type EditorSourceState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; html: string; css: string; fontUrls: string[]; source: "draft" | "preview" }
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
          const parsed = parseHtmlForGrapesEditor(draft.html);
          const rawCss = draft.css?.trim() || parsed.css;
          const css = adaptSiteCssForGrapesCanvas(rawCss, parsed.bodyClass);
          if (!cancelled) {
            setState({ kind: "ready", html: parsed.html, css, fontUrls: parsed.fontUrls, source: "draft" });
          }
          return;
        }

        await postGenerationRender(id);
        const raw = await fetchSelfContainedPreviewHtml(id);
        const parsed = parseHtmlForGrapesEditor(raw);
        if (!cancelled) {
          setState({ kind: "ready", html: parsed.html, css: parsed.css, fontUrls: parsed.fontUrls, source: "preview" });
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