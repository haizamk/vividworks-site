import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  Eye,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Alert } from "../../components/ui/Alert.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import {
  MAX_VIDEO_UPLOAD_BYTES,
  deleteMediaItem,
  fetchMediaCollection,
  saveMediaVideoLink,
  updateMediaItem,
  uploadCustomerMedia,
  type CustomerUploadedMedia,
  type MediaCollectionSummary,
} from "../../lib/customerMediaApi.ts";
import { cx } from "../../lib/cx.ts";
import {
  buildVideoEmbedUrl,
  formatMediaBytes,
  parseVideoSource,
} from "../../lib/videoEmbed.ts";
import { StudioShell } from "./Shell.tsx";

type TypeTab = "all" | "image" | "video" | "ai" | "link";

function CopyBtn({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <button
      type="button"
      onClick={() => void onCopy()}
      title="Salin pautan media"
      className="inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-semibold text-[#111827] transition hover:bg-[#F3F4F6]"
    >
      {copied ? (
        <>
          <Check size={12} className="text-[#0F6B54]" />
          <span>Disalin</span>
        </>
      ) : (
        <>
          <Copy size={12} />
          <span>Salin</span>
        </>
      )}
    </button>
  );
}

export function MediaPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<CustomerUploadedMedia[]>([]);
  const [folders, setFolders] = useState<string[]>(["Umum", "Logo", "Hero", "Produk", "Video"]);
  const [summary, setSummary] = useState<MediaCollectionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [typeTab, setTypeTab] = useState<TypeTab>("all");
  const [folderFilter, setFolderFilter] = useState("Semua");
  const [searchInput, setSearchInput] = useState("");

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadFolder, setUploadFolder] = useState("Umum");

  // Save Video Link Modal
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [linkFolder, setLinkFolder] = useState("Video");
  const [linkBusy, setLinkBusy] = useState(false);

  // Preview Modal
  const [previewItem, setPreviewItem] = useState<CustomerUploadedMedia | null>(null);

  // Edit Modal (Rename / Move Folder)
  const [editItem, setEditItem] = useState<CustomerUploadedMedia | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editFolder, setEditFolder] = useState("Umum");
  const [editBusy, setEditBusy] = useState(false);

  // Delete busy id
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const col = await fetchMediaCollection({ limit: 250 });
      setItems(col.data);
      setFolders(col.folders);
      setSummary(col.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuatkan Koleksi Media.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const filteredItems = useMemo(() => {
    const needle = searchInput.trim().toLowerCase();
    return items.filter((item) => {
      const mType = item.media_type ?? "image";
      const src = item.source ?? "upload";
      if (typeTab === "image" && mType !== "image") return false;
      if (typeTab === "video" && mType !== "video") return false;
      if (typeTab === "link" && mType !== "video_link") return false;
      if (typeTab === "ai" && src !== "ai_generated") return false;
      if (folderFilter !== "Semua" && (item.folder ?? "Umum") !== folderFilter) return false;
      if (needle) {
        const hay = `${item.label} ${item.folder ?? ""} ${item.video_provider ?? ""} ${item.public_url}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, typeTab, folderFilter, searchInput]);

  const usagePercent = useMemo(() => {
    if (!summary?.quota_bytes || summary.quota_bytes <= 0) return 0;
    return Math.min(100, Math.round((summary.used_bytes / summary.quota_bytes) * 100));
  }, [summary]);

  const parsedLinkPreview = useMemo(() => parseVideoSource(linkUrl), [linkUrl]);

  async function handleFilesUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setNotice(null);
    setUploading(true);
    let okCount = 0;

    try {
      for (const file of Array.from(fileList)) {
        const isVideo = file.type === "video/mp4" || file.type === "video/webm";
        if (isVideo && summary && !summary.video_upload_allowed) {
          throw new Error(
            "Muat naik fail video (MP4/WebM) hanya dibuka untuk pelan Grow, GOSME Suite (Pro) dan Elite. Gunakan butang 'Simpan Pautan Video' untuk pautan YouTube/TikTok/FB.",
          );
        }
        if (isVideo && file.size > MAX_VIDEO_UPLOAD_BYTES) {
          throw new Error(`Video "${file.name}" melebihi had maksimum 25 MB.`);
        }
        await uploadCustomerMedia(file, undefined, undefined, isVideo ? "Video" : uploadFolder);
        okCount += 1;
      }
      if (okCount > 0) {
        setNotice(`${okCount} fail media berjaya dimuat naik ke Koleksi Media (Cloudflare R2).`);
      }
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat naik fail media.");
      if (okCount > 0) await loadMedia();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSaveVideoLink(event: FormEvent) {
    event.preventDefault();
    if (!linkUrl.trim()) return;
    setLinkBusy(true);
    setError(null);
    try {
      const created = await saveMediaVideoLink({
        url: linkUrl.trim(),
        label: linkLabel.trim() || undefined,
        folder: linkFolder.trim() || "Video",
      });
      setNotice(`Pautan video "${created.label}" berjaya disimpan ke Koleksi Media.`);
      setLinkUrl("");
      setLinkLabel("");
      setLinkModalOpen(false);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pautan video.");
    } finally {
      setLinkBusy(false);
    }
  }

  async function handleUpdateItem(event: FormEvent) {
    event.preventDefault();
    if (!editItem || !editLabel.trim()) return;
    setEditBusy(true);
    setError(null);
    try {
      await updateMediaItem(editItem.id, {
        label: editLabel.trim(),
        folder: editFolder.trim() || "Umum",
      });
      setNotice("Maklumat media berjaya dikemas kini.");
      setEditItem(null);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengemas kini media.");
    } finally {
      setEditBusy(false);
    }
  }

  async function handleDelete(item: CustomerUploadedMedia) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Padam "${item.label}" secara kekal daripada Koleksi Media${item.r2_key ? " dan Cloudflare R2" : ""}? Laman web yang masih menggunakan pautan ini mungkin kehilangan visual tersebut.`,
      )
    ) {
      return;
    }
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteMediaItem(item.id, item.origin ?? "upload");
      setNotice(`"${item.label}" telah dipadam.`);
      await loadMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memadam aset media.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <StudioShell title="Media Saya">
      <div className="space-y-5">
        {/* Page Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">Koleksi Media</h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Semua gambar, video R2, pautan video (YouTube / TikTok / FB) dan gambar janaan AI
              anda disatukan di sini.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLinkModalOpen(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D1D5DB] bg-white px-4 text-xs font-bold text-[#111827] transition hover:bg-[#F3F4F6]"
            >
              <Link2 size={14} className="text-[#0F6B54]" />
              Simpan Pautan Video
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#095640] disabled:opacity-60"
            >
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? "Memuat naik…" : "Muat Naik Media"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={
                summary?.video_upload_allowed
                  ? "image/jpeg,image/png,image/webp,video/mp4,video/webm"
                  : "image/jpeg,image/png,image/webp"
              }
              className="hidden"
              onChange={(e) => void handleFilesUpload(e.target.files)}
            />
          </div>
        </div>

        {notice ? <Alert tone="gosme">{notice}</Alert> : null}
        {error ? <Alert tone="danger">{error}</Alert> : null}

        {/* Storage Quota & Summary Bar */}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold tracking-wider text-[#64748B] uppercase">
                  Storan Cloudflare R2
                </p>
                <p className="mt-1 text-xl font-bold text-[#111827]">
                  {summary ? formatMediaBytes(summary.used_bytes) : "—"}
                  <span className="ml-1.5 text-sm font-medium text-[#64748B]">
                    /{" "}
                    {summary
                      ? summary.quota_bytes
                        ? formatMediaBytes(summary.quota_bytes)
                        : "Custom (Elite)"
                      : "—"}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                <span className="rounded-full bg-[#F3F4F6] px-2.5 py-1 text-[#374151]">
                  {summary?.image_count ?? 0} Gambar
                </span>
                <span className="rounded-full bg-[#E8F3EF] px-2.5 py-1 text-[#0F6B54]">
                  {summary?.ai_count ?? 0} AI
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
                  {summary?.video_count ?? 0} Video R2
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-rose-700">
                  {summary?.link_count ?? 0} Pautan
                </span>
              </div>
            </div>
            {summary?.quota_bytes ? (
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                <div
                  className={cx(
                    "h-full rounded-full transition-all",
                    usagePercent >= 90 ? "bg-rose-600" : usagePercent >= 75 ? "bg-amber-500" : "bg-[#0F6B54]",
                  )}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            ) : null}
            {summary && !summary.video_upload_allowed ? (
              <p className="mt-3 text-xs text-[#64748B]">
                Muat naik fail video (MP4/WebM) ke R2 dibuka untuk pelan{" "}
                <strong className="text-[#111827]">Grow, GOSME Suite (Pro) &amp; Elite</strong>.{" "}
                <Link to="/studio/langganan" className="font-bold text-[#0F6B54] underline">
                  Naik Taraf Pelan
                </Link>
              </p>
            ) : null}
          </div>

          {/* Drag & Drop Quick Upload Box */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              void handleFilesUpload(e.dataTransfer.files);
            }}
            className={cx(
              "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 text-center transition",
              dragActive
                ? "border-[#0F6B54] bg-[#E8F3EF]"
                : "border-[#CBD5E1] bg-[#FAF9F6] hover:border-[#0F6B54]/60",
            )}
          >
            <Upload size={20} className="text-[#0F6B54]" />
            <p className="mt-1.5 text-xs font-bold text-[#111827]">Seret fail masuk ke sini</p>
            <p className="mt-0.5 text-[11px] text-[#64748B]">
              {summary?.video_upload_allowed
                ? "JPG / PNG / WebP (5 MB) · MP4 / WebM (25 MB)"
                : "JPG / PNG / WebP (5 MB)"}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] font-medium text-[#64748B]">Folder:</span>
              <select
                value={uploadFolder}
                onChange={(e) => setUploadFolder(e.target.value)}
                className="h-7 rounded-lg border border-[#D1D5DB] bg-white px-2 text-[11px] font-medium"
              >
                {folders
                  .filter((f) => f !== "Janaan AI")
                  .map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `Semua (${summary?.total_count ?? items.length})` },
                  { id: "image", label: `Gambar (${summary?.image_count ?? 0})` },
                  { id: "ai", label: `Janaan AI (${summary?.ai_count ?? 0})` },
                  { id: "video", label: `Video R2 (${summary?.video_count ?? 0})` },
                  { id: "link", label: `Pautan Video (${summary?.link_count ?? 0})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTypeTab(tab.id)}
                  className={cx(
                    "h-8 cursor-pointer rounded-full px-3.5 text-xs font-bold transition",
                    typeTab === tab.id
                      ? "bg-[#0F6B54] text-white"
                      : "bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-52 sm:w-64">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9CA3AF]"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari nama, folder atau sumber…"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] pr-3 pl-9 text-xs focus:border-[#0F6B54] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => void loadMedia()}
                title="Muat semula"
                className="grid size-9 cursor-pointer place-items-center rounded-xl border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-3">
            <FolderOpen size={13} className="mr-1 text-[#64748B]" />
            {["Semua", ...folders].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolderFilter(f)}
                className={cx(
                  "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                  folderFilter === f
                    ? "border-[#0F6B54] bg-[#E8F3EF] text-[#0F6B54]"
                    : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#CBD5E1]",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Media Grid */}
        {loading && items.length === 0 ? (
          <div className="flex items-center justify-center rounded-2xl border border-[#E5E3DC] bg-white py-20 text-sm text-[#64748B]">
            <Loader2 size={18} className="mr-2 animate-spin text-[#0F6B54]" />
            Memuatkan Koleksi Media…
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center">
            <ImageIcon size={32} className="mx-auto text-[#9CA3AF]" />
            <h2 className="mt-3 text-base font-bold text-[#111827]">Tiada media dijumpai</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Cuba tukar penapis atau muat naik gambar / video baharu untuk mula menyusun aset
              jenama anda.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-4 text-xs font-bold text-white hover:bg-[#095640]"
              >
                <Plus size={14} /> Muat Naik Media
              </button>
              <button
                type="button"
                onClick={() => setLinkModalOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D1D5DB] bg-white px-4 text-xs font-bold text-[#111827] hover:bg-[#F3F4F6]"
              >
                <Film size={14} /> Simpan Pautan Video
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => {
              const isVideo = item.media_type === "video";
              const isLink = item.media_type === "video_link";
              const isAi = item.source === "ai_generated";
              const canEdit = item.origin !== "ai_generated";
              const isDeleting = deletingId === item.id;

              return (
                <article
                  key={`${item.origin ?? "up"}-${item.id}`}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white shadow-xs transition hover:border-[#0F6B54]/60 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                    {isVideo ? (
                      <video
                        src={item.public_url}
                        muted
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                    ) : isLink ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-4 text-center text-white">
                        <Video size={32} className="text-[#34D399]" />
                        <span className="mt-2 rounded-full bg-white/15 px-3 py-0.5 text-[10px] font-bold uppercase">
                          {item.video_provider ?? "Video"}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={item.public_url}
                        alt={item.label}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    )}

                    <span
                      className={cx(
                        "absolute top-2 left-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs",
                        isAi
                          ? "bg-[#0F6B54]"
                          : isVideo
                            ? "bg-indigo-600"
                            : isLink
                              ? "bg-rose-600"
                              : "bg-black/70",
                      )}
                    >
                      {isAi ? <Sparkles size={10} /> : null}
                      {isAi ? "Janaan AI" : isVideo ? "Video R2" : isLink ? "Pautan Video" : "Muat Naik"}
                    </span>

                    <button
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      title="Pratonton penuh"
                      className="absolute right-2 bottom-2 grid size-8 cursor-pointer place-items-center rounded-full bg-black/65 text-white transition hover:bg-black/85"
                    >
                      <Eye size={14} />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <h3 className="truncate text-sm font-bold text-[#111827]">{item.label}</h3>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#64748B]">
                      <span className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-medium text-[#374151]">
                        {item.folder ?? "Umum"}
                      </span>
                      <span>
                        {item.size_bytes > 0 ? formatMediaBytes(item.size_bytes) : item.video_provider ?? "URL"}
                      </span>
                    </div>

                    <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-[#F1F5F9] pt-3">
                      <CopyBtn url={item.public_url} />
                      <div className="flex items-center gap-1">
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => {
                              setEditItem(item);
                              setEditLabel(item.label);
                              setEditFolder(item.folder ?? "Umum");
                            }}
                            title="Sunting nama & folder"
                            className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]"
                          >
                            <Pencil size={13} />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDelete(item)}
                          title="Padam media"
                          className="grid size-8 cursor-pointer place-items-center rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        >
                          {isDeleting ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Save Video Link Modal */}
      <Modal
        open={linkModalOpen}
        title="Simpan Pautan Video"
        description="Simpan pautan YouTube, TikTok, Facebook Video, atau Vimeo ke Koleksi Media untuk kegunaan semula di Editor Website."
        onClose={() => setLinkModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSaveVideoLink(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">
              URL Video / Kod Embed Iframe
            </label>
            <textarea
              rows={2}
              required
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... atau TikTok / Facebook Video"
              className="w-full rounded-xl border border-[#D1D5DB] px-3 py-2 text-xs focus:border-[#0F6B54] focus:outline-none"
            />
            {parsedLinkPreview ? (
              <p className="mt-1 text-[11px] font-semibold text-[#0F6B54]">
                Dikesan: {parsedLinkPreview.providerLabel} (Nisbah cadangan {parsedLinkPreview.suggestedAspectRatio})
              </p>
            ) : linkUrl.trim() ? (
              <p className="mt-1 text-[11px] text-rose-600">
                Pautan tidak disokong. Gunakan URL HTTPS daripada YouTube, TikTok, Facebook, atau Vimeo.
              </p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#111827]">Nama / Label</label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="cth. Video Testimoni Produk"
                className="h-9 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#111827]">Folder</label>
              <select
                value={linkFolder}
                onChange={(e) => setLinkFolder(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#D1D5DB] bg-white px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
              >
                {folders
                  .filter((f) => f !== "Janaan AI")
                  .map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLinkModalOpen(false)}
              className="h-9 cursor-pointer rounded-xl border border-[#D1D5DB] px-4 text-xs font-semibold text-[#374151]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!parsedLinkPreview || linkBusy}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white hover:bg-[#095640] disabled:opacity-50"
            >
              {linkBusy ? <Loader2 size={13} className="animate-spin" /> : null}
              Simpan ke Koleksi
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={previewItem !== null}
        title={previewItem?.label ?? "Pratonton Media"}
        description={previewItem?.public_url}
        onClose={() => setPreviewItem(null)}
      >
        {previewItem ? (
          <div className="space-y-4">
            {previewItem.media_type === "video" ? (
              <video
                src={previewItem.public_url}
                controls
                playsInline
                className="max-h-[60vh] w-full rounded-xl bg-black"
              />
            ) : previewItem.media_type === "video_link" ? (
              (() => {
                const parsed = parseVideoSource(previewItem.public_url);
                if (!parsed) {
                  return <p className="text-xs text-[#64748B]">Tidak dapat memaparkan pratonton.</p>;
                }
                return (
                  <div
                    className="mx-auto w-full overflow-hidden rounded-xl bg-black"
                    style={{
                      aspectRatio: parsed.suggestedAspectRatio === "9:16" ? "9 / 16" : "16 / 9",
                      maxWidth: parsed.suggestedAspectRatio === "9:16" ? "320px" : "100%",
                    }}
                  >
                    <iframe
                      src={buildVideoEmbedUrl(parsed, {
                        autoplay: false,
                        loop: false,
                        muted: false,
                        controls: true,
                        aspectRatio: parsed.suggestedAspectRatio,
                      })}
                      title={previewItem.label}
                      className="h-full w-full border-0"
                      allow="clipboard-write; encrypted-media; picture-in-picture; fullscreen"
                    />
                  </div>
                );
              })()
            ) : (
              <img
                src={previewItem.public_url}
                alt={previewItem.label}
                className="mx-auto max-h-[60vh] rounded-xl border border-[#E5E7EB] object-contain"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                Folder: <strong className="text-[#111827]">{previewItem.folder ?? "Umum"}</strong>
                {previewItem.size_bytes > 0 ? ` · ${formatMediaBytes(previewItem.size_bytes)}` : ""}
              </span>
              <CopyBtn url={previewItem.public_url} />
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Edit Modal */}
      <Modal
        open={editItem !== null}
        title="Sunting Maklumat Media"
        description="Tukar nama label (alt text SEO) atau pindahkan fail ke folder lain."
        onClose={() => setEditItem(null)}
      >
        <form onSubmit={(e) => void handleUpdateItem(e)} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Nama / Alt Text</label>
            <input
              type="text"
              required
              value={editLabel}
              onChange={(e) => setEditLabel(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#111827]">Folder Maya</label>
            <input
              type="text"
              list="gosme-media-folders"
              value={editFolder}
              onChange={(e) => setEditFolder(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
            />
            <datalist id="gosme-media-folders">
              {folders
                .filter((f) => f !== "Janaan AI")
                .map((f) => (
                  <option key={f} value={f} />
                ))}
            </datalist>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="h-9 cursor-pointer rounded-xl border border-[#D1D5DB] px-4 text-xs font-semibold text-[#374151]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={editBusy || !editLabel.trim()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white hover:bg-[#095640] disabled:opacity-50"
            >
              {editBusy ? <Loader2 size={13} className="animate-spin" /> : null}
              Simpan Perubahan
            </button>
          </div>
        </form>
      </Modal>
    </StudioShell>
  );
}
