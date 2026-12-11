import { useState } from "react";
import { Button } from "../ui/Button.tsx";
import { Modal } from "../ui/Modal.tsx";
import { IdentityApiError } from "../../lib/identityApi.ts";
import { postGenerationPublish } from "../../lib/projectApi.ts";

type EditorPublishModalProps = {
  open: boolean;
  generationId: string;
  onClose: () => void;
};

export function EditorPublishModal({ open, generationId, onClose }: EditorPublishModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [entryUrl, setEntryUrl] = useState<string | null>(null);
  const [siteUrl, setSiteUrl] = useState<string | null>(null);
  const [releaseId, setReleaseId] = useState<string | null>(null);

  async function onPublish() {
    setError(null);
    setBusy(true);
    try {
      const result = await postGenerationPublish(generationId, { slug: slug.trim() || undefined });
      const url = result.urls?.entry_url ?? null;
      const friendly = result.urls?.site_url ?? result.publication?.site_url ?? null;
      setEntryUrl(url);
      setSiteUrl(friendly);
      setReleaseId(result.release_id ?? null);
      if (result.publication_error?.slug?.[0]) {
        setError(result.publication_error.slug[0]);
      }
    } catch (caught) {
      if (caught instanceof IdentityApiError) {
        setError(caught.message);
      } else {
        setError("Penerbitan gagal. Cuba lagi sebentar.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    setEntryUrl(null);
    setSiteUrl(null);
    setReleaseId(null);
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      title={entryUrl ? "Laman diterbitkan" : "Terbitkan versi immutable"}
      description={
        entryUrl
          ? "URL subdomain (jika slug diisi) ialah alamat mesra pelanggan. URL API kekal sebagai sandaran capability."
          : "Cipta salinan statik HTML/CSS daripada SiteSpec. Isi slug untuk subdomain awam (contoh: kedai-demo → kedai-demo.sites-staging…)."
      }
      onClose={handleClose}
    >
      {entryUrl ? (
        <div className="space-y-3 text-sm">
          {releaseId ? (
            <p className="text-fp-muted">
              Release ID: <span className="font-mono text-xs">{releaseId}</span>
            </p>
          ) : null}
          {siteUrl ? (
            <p>
              Laman:{" "}
              <a href={siteUrl} target="_blank" rel="noreferrer" className="break-all font-semibold text-fp-indigo underline">
                {siteUrl}
              </a>
            </p>
          ) : null}
          <p className="text-fp-muted">
            Capability:{" "}
            <a href={entryUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs underline">
              {entryUrl}
            </a>
          </p>
          <Button variant="indigo" onClick={handleClose}>
            Tutup
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <label className="block text-sm font-medium" htmlFor="publish-slug">
            Slug subdomain (opsyenal)
            <input
              id="publish-slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              placeholder="kedai-demo"
              className="mt-2 w-full rounded-xl border border-fp-line px-3 py-2 font-mono text-sm"
              autoComplete="off"
            />
          </label>
          {error ? (
            <p className="text-sm text-[#9f1239]" role="alert">
              {error}
            </p>
          ) : null}
          <Button variant="indigo" disabled={busy} onClick={() => void onPublish()}>
            {busy ? "Menerbitkan…" : "Terbitkan sekarang"}
          </Button>
          <Button variant="ghost" onClick={handleClose}>
            Batal
          </Button>
        </div>
      )}
    </Modal>
  );
}