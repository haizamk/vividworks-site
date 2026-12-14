import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { IdentityApiError } from "../lib/identityApi.ts";
import { fetchSelfContainedPreviewHtml, postGenerationRender } from "../lib/projectApi.ts";
import { Seo } from "../components/seo/Seo.tsx";

export default function GenerationPreviewPage() {
  const [params] = useSearchParams();
  const generationId = params.get("generation")?.trim() ?? "";
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!generationId) {
      setError("ID penjanaan tidak diberikan.");
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        await postGenerationRender(generationId);
        const doc = await fetchSelfContainedPreviewHtml(generationId);
        if (!cancelled) setHtml(doc);
      } catch (caught) {
        if (cancelled) return;
        if (caught instanceof IdentityApiError) {
          setError(caught.message);
        } else {
          setError("Pratonton tidak dapat dimuatkan.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [generationId]);

  return (
    <div className="fp-shell flex min-h-screen flex-col bg-fp-surface text-fp-ink">
      <Seo title="Pratonton penjanaan" description="Pratonton HTML autentikasi dalam platform GOSME." path="/studio/preview" noIndex />
      <header className="flex h-14 items-center justify-between border-b border-fp-line bg-white px-4">
        <p className="text-sm font-semibold">Pratonton dalam platform</p>
        <Link to="/studio" className="text-sm font-semibold text-fp-indigo">
          Kembali ke Studio
        </Link>
      </header>
      <div className="flex flex-1 flex-col">
        {loading ? (
          <p className="p-6 text-sm text-fp-muted">Menyediakan pratonton…</p>
        ) : null}
        {error ? (
          <p className="p-6 text-sm text-[#9f1239]" role="alert">
            {error}
          </p>
        ) : null}
        {html ? (
          <iframe
            title="Pratonton HTML penjanaan"
            className="min-h-[calc(100vh-3.5rem)] w-full flex-1 border-0 bg-white"
            sandbox="allow-same-origin"
            srcDoc={html}
          />
        ) : null}
      </div>
    </div>
  );
}