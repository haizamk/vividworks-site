import { useState } from "react";
import { IdentityApiError } from "../../lib/identityApi.ts";
import {
  fetchGenerationPreviewHtml,
  openPreviewHtmlInNewTab,
  postGenerationRender,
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
      const html = await fetchGenerationPreviewHtml(generationId);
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
    <div className="mt-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => void onPreview()}
        className="inline-flex h-9 items-center justify-center rounded-xl bg-fp-indigo px-4 text-xs font-semibold text-white disabled:opacity-50"
      >
        {busy ? "Menyediakan pratonton…" : "Buka pratonton HTML"}
      </button>
      {error ? (
        <p className="mt-2 text-xs text-[#9f1239]" role="alert">
          {error}
        </p>
      ) : (
        <p className="mt-2 text-xs text-fp-muted">
          Pratonton memerlukan log masuk; CSS mungkin terhad dalam tab baharu sehingga PREVIEW-URL hosting penuh.
        </p>
      )}
    </div>
  );
}