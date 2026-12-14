import { useState } from "react";
import { Link } from "react-router-dom";
import { IdentityApiError } from "../../lib/identityApi.ts";
import {
  fetchSelfContainedPreviewHtml,
  openPreviewHtmlInNewTab,
  postGenerationRender,
  previewStudioPath,
} from "../../lib/projectApi.ts";

type GenerationPreviewButtonProps = {
  generationId: string;
};

export function GenerationPreviewButton({ generationId }: GenerationPreviewButtonProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPreview() {
    setError(null);
    setBusy(true);
    try {
      await postGenerationRender(generationId);
      const html = await fetchSelfContainedPreviewHtml(generationId);
      openPreviewHtmlInNewTab(html);
    } catch (caught) {
      if (caught instanceof IdentityApiError) {
        setError(caught.message);
      } else {
        setError("Pratonton gagal dibuka. Cuba lagi sebentar.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      <button
        type="button"
        disabled={busy}
        onClick={() => void onPreview()}
        className="inline-flex h-9 items-center justify-center rounded-xl bg-fp-indigo px-4 text-xs font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Menyediakan pratonton…" : "Buka pratonton (tab baharu)"}
      </button>
      <Link
        to={previewStudioPath(generationId)}
        className="inline-flex h-9 items-center justify-center rounded-xl border border-fp-line bg-white px-4 text-xs font-semibold text-fp-ink"
      >
        Pratonton dalam Studio
      </Link>
      {error ? (
        <p className="w-full text-xs text-[#9f1239]" role="alert">
          {error}
        </p>
      ) : (
        <p className="w-full text-xs text-fp-muted">
          Pratonton autentikasi melalui API production; gaya dilampirkan dalam HTML (PREVIEW-URL-1).
        </p>
      )}
    </div>
  );
}