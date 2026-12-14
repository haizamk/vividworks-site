import { useEffect, useState } from "react";
import { IdentityApiError } from "../lib/identityApi.ts";
import { bodyHtmlForGrapesEditor } from "../lib/previewHtmlForEditor.ts";
import { fetchSelfContainedPreviewHtml, postGenerationRender } from "../lib/projectApi.ts";

type PreviewDocState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; html: string }
  | { kind: "error"; message: string };

export function useGenerationPreviewDocument(generationId: string | null | undefined): PreviewDocState {
  const [state, setState] = useState<PreviewDocState>({ kind: "idle" });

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
        await postGenerationRender(id);
        const raw = await fetchSelfContainedPreviewHtml(id);
        const html = bodyHtmlForGrapesEditor(raw);
        if (!cancelled) {
          setState({ kind: "ready", html });
        }
      } catch (caught) {
        if (cancelled) return;
        const message =
          caught instanceof IdentityApiError
            ? caught.message
            : "Gagal memuatkan HTML pratonton untuk editor.";
        setState({ kind: "error", message });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [generationId]);

  return state;
}