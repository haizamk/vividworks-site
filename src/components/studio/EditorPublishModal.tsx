import { useState } from "react";
import { Check, Copy, ExternalLink, Globe } from "lucide-react";
import { Modal } from "../ui/Modal.tsx";
import { IdentityApiError } from "../../lib/identityApi.ts";
import { postGenerationPublish } from "../../lib/projectApi.ts";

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
  defaultPublishSlug,
  publishParentHost,
  onClose,
}: EditorPublishModalProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const normalizedSlug = defaultPublishSlug?.trim().toLowerCase() ?? "";
  const parentHost = publishParentHost?.trim() || "gosme.my";
  const targetHost = normalizedSlug ? `https://${normalizedSlug}.${parentHost}` : null;

  async function onPublish() {
    setError(null);
    setBusy(true);
    try {
      const result = await postGenerationPublish(generationId, {
        slug: normalizedSlug || undefined,
      });
      const friendly =
        result.urls?.site_url ??
        result.publication?.site_url ??
        targetHost ??
        result.urls?.entry_url ??
        null;
      setPublishedUrl(friendly);
      if (result.publication_error?.slug?.[0]) {
        setError(result.publication_error.slug[0]);
      }
    } catch (caught) {
      if (caught instanceof IdentityApiError) {
        setError(caught.message);
      } else {
        setError("Penerbitan tidak berjaya buat sementara waktu. Sila cuba lagi.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleClose() {
    setPublishedUrl(null);
    setCopied(false);
    setError(null);
    onClose();
  }

  return (
    <Modal
      open={open}
      title={publishedUrl ? "Laman web anda kini live" : "Terbitkan laman web"}
      description={
        publishedUrl
          ? "Perubahan terkini telah diterbitkan dan boleh dilayari oleh pelanggan anda sekarang."
          : "Semua suntingan terkini akan diterbitkan terus ke alamat laman web perniagaan anda."
      }
      onClose={handleClose}
    >
      {publishedUrl ? (
        <div className="space-y-5">
          <div className="border border-[#E8EAE8] bg-[#F9F9F8] p-4">
            <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-[#0F6B54] uppercase">
              <span className="size-1.5 rounded-full bg-[#0F6B54]" aria-hidden="true" />
              ALAMAT LAMAN WEB ANDA
            </div>
            <a
              href={publishedUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 break-all text-base font-semibold text-[#051303] underline underline-offset-4 hover:text-[#0F6B54]"
            >
              {publishedUrl}
              <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
            </a>
          </div>

          {error ? (
            <p className="border border-[#F2BCC6] bg-[#FDF1F3] px-3.5 py-2.5 text-xs text-[#9F1D35]" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={publishedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#051303] px-5 text-xs font-medium text-white transition-opacity hover:opacity-90"
            >
              Buka Laman
              <ExternalLink size={13} aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(publishedUrl);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E8EAE8] bg-white px-4 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303]"
            >
              {copied ? <Check size={13} className="text-[#0F6B54]" aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              {copied ? "Pautan Disalin" : "Salin Pautan"}
            </button>

            <button
              type="button"
              onClick={handleClose}
              className="ml-auto inline-flex h-10 cursor-pointer items-center justify-center rounded-full px-4 text-xs font-medium text-[#52525B] hover:text-[#051303]"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {targetHost ? (
            <div className="flex items-center gap-3 border border-[#E8EAE8] bg-[#F9F9F8] p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#EAF5F0] text-[#0F6B54]">
                <Globe size={16} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">
                  ALAMAT PENERBITAN
                </p>
                <p className="mt-0.5 truncate font-mono text-sm font-semibold text-[#051303]">{targetHost}</p>
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="border border-[#F2BCC6] bg-[#FDF1F3] px-3.5 py-2.5 text-xs text-[#9F1D35]" role="alert">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void onPublish()}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-[#051303] px-5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Sedang menerbitkan…" : "Terbitkan Sekarang"}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#E8EAE8] bg-white px-4 text-xs font-medium text-[#051303] hover:border-[#051303]"
            >
              Batal
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
