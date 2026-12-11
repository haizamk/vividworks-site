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
  const [entryUrl, setEntryUrl] = useState<string | null>(null);
  const [releaseId, setReleaseId] = useState<string | null>(null);

  async function onPublish() {
    setError(null);
    setBusy(true);
    try {
      const result = await postGenerationPublish(generationId);
      const url = result.urls?.entry_url ?? null;
      setEntryUrl(url);
      setReleaseId(result.release_id ?? null);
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
          ? "URL di bawah boleh dikongsi tanpa log masuk (staging). Setiap terbitan ialah salinan baharu yang tidak ditulis ganti."
          : "Cipta salinan statik HTML/CSS daripada SiteSpec semasa pada pelayan. HOST-SUBDOMAIN-1 / domain pelanggan masih akan datang."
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
          <p>
            <a href={entryUrl} target="_blank" rel="noreferrer" className="break-all font-semibold text-fp-indigo underline">
              {entryUrl}
            </a>
          </p>
          <Button variant="indigo" onClick={handleClose}>
            Tutup
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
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