import { useEffect, useState } from "react";
import { Button } from "../ui/Button.tsx";
import { Modal } from "../ui/Modal.tsx";
import { IdentityApiError } from "../../lib/identityApi.ts";
import {
  listProjectReleases,
  postGenerationPublish,
  postPublicationRollback,
  type ProjectReleaseRow,
} from "../../lib/projectApi.ts";

type EditorPublishModalProps = {
  open: boolean;
  generationId: string;
  projectId?: string | null;
  defaultPublishSlug?: string | null;
  publishParentHost?: string | null;
  onClose: () => void;
};

export function EditorPublishModal({
  open,
  generationId,
  projectId,
  defaultPublishSlug,
  publishParentHost,
  onClose,
}: EditorPublishModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [entryUrl, setEntryUrl] = useState<string | null>(null);
  const [siteUrl, setSiteUrl] = useState<string | null>(null);
  const [releaseId, setReleaseId] = useState<string | null>(null);
  const [releases, setReleases] = useState<ProjectReleaseRow[]>([]);

  useEffect(() => {
    if (!open || entryUrl) {
      return;
    }
    if (defaultPublishSlug?.trim()) {
      setSlug(defaultPublishSlug.trim().toLowerCase());
    }
  }, [open, defaultPublishSlug, entryUrl]);

  useEffect(() => {
    if (!open || !projectId || !entryUrl) {
      return;
    }
    void (async () => {
      try {
        const list = await listProjectReleases(projectId);
        setReleases(list.releases);
        if (list.active_release_id) {
          setReleaseId(list.active_release_id);
        }
      } catch {
        setReleases([]);
      }
    })();
  }, [open, projectId, entryUrl]);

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

  async function onRollback(targetId: string) {
    if (!projectId) return;
    setError(null);
    setBusy(true);
    try {
      const result = await postPublicationRollback(projectId, targetId);
      setReleaseId(result.active_release_id);
      const list = await listProjectReleases(projectId);
      setReleases(list.releases);
      if (result.urls?.site_url) {
        setSiteUrl(result.urls.site_url);
      }
    } catch (caught) {
      if (caught instanceof IdentityApiError) {
        setError(caught.message);
      } else {
        setError("Rollback gagal.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    setEntryUrl(null);
    setSiteUrl(null);
    setReleaseId(null);
    setReleases([]);
    setError(null);
    onClose();
  }

  const inactiveReleases = releases.filter((row) => !row.is_active);
  const parentHost = publishParentHost?.trim() || "gosme.my";
  const previewHost = slug.trim() ? `https://${slug.trim().toLowerCase()}.${parentHost}/` : null;

  return (
    <Modal
      open={open}
      title={entryUrl ? "Laman diterbitkan" : "Terbitkan versi immutable"}
      description={
        entryUrl
          ? "URL subdomain ialah alamat mesra. Rollback menukar release aktif tanpa memadam salinan immutable."
          : "Cipta salinan statik HTML/CSS daripada SiteSpec. Isi slug untuk subdomain awam."
      }
      onClose={handleClose}
    >
      {entryUrl ? (
        <div className="space-y-3 text-sm">
          {releaseId ? (
            <p className="text-fp-muted">
              Release aktif: <span className="font-mono text-xs">{releaseId}</span>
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
          {projectId && inactiveReleases.length > 0 ? (
            <div className="rounded-xl border border-fp-line bg-fp-surface p-3">
              <p className="font-semibold">Rollback release</p>
              <ul className="mt-2 space-y-2">
                {inactiveReleases.map((row) => (
                  <li key={row.release_id} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs">{row.release_id.slice(0, 8)}…</span>
                    <Button variant="indigoSecondary" disabled={busy} onClick={() => void onRollback(row.release_id)}>
                      Jadikan aktif
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {error ? (
            <p className="text-sm text-[#9f1239]" role="alert">
              {error}
            </p>
          ) : null}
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
              placeholder={defaultPublishSlug?.trim() || "kedai-demo"}
              className="mt-2 w-full rounded-xl border border-fp-line px-3 py-2 font-mono text-sm"
              autoComplete="off"
            />
          </label>
          {previewHost ? (
            <p className="text-xs text-fp-muted">
              URL awam:{" "}
              <span className="font-mono text-fp-ink">{previewHost}</span>
            </p>
          ) : (
            <p className="text-xs text-fp-muted">
              Gunakan huruf kecil, nombor dan sempang. Contoh: <span className="font-mono">khairul-haizam</span>
              .{parentHost}
            </p>
          )}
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