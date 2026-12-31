import { useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Loader2,
  Search,
  Sparkles,
  Upload,
  Video,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  dispatchAiImageGeneration,
  fetchAiRoutingJob,
  fetchAiRoutingQuota,
  type AiRoutingQuotaResponse,
} from "../../lib/aiRoutingApi.ts";
import {
  MAX_VIDEO_UPLOAD_BYTES,
  fetchMediaCollection,
  saveMediaVideoLink,
  uploadCustomerMedia,
  type CustomerUploadedMedia,
  type MediaCollectionSummary,
} from "../../lib/customerMediaApi.ts";
import { cx } from "../../lib/cx.ts";
import {
  buildResponsiveVideoHtml,
  buildVideoEmbedUrl,
  formatMediaBytes,
  parseVideoSource,
  type VideoAspectRatio,
  type VideoPlayerOptions,
} from "../../lib/videoEmbed.ts";

type ModalTab = "gallery" | "video" | "upload" | "ai" | "url";

const QUICK_MEDIA_PRESETS = [
  { label: "Dapur & Kafe", url: "/templates/food-restaurant-desktop.svg" },
  { label: "Klinik & Kesihatan", url: "/templates/klinik-kesihatan-desktop.svg" },
  { label: "Kedai & Runcit", url: "/templates/modern-commerce-desktop.svg" },
  { label: "Butik & Fesyen", url: "/templates/fesyen-muslimah-desktop.svg" },
] as const;

export type KoleksiMediaModalProps = {
  open: boolean;
  onClose: () => void;
  projectId?: string | null;
  selectedImageUrl?: string | null;
  allowVideoReplace?: boolean;
  defaultTab?: ModalTab;
  onSelectImage: (url: string, alt?: string) => void;
  onInsertVideoHtml?: (html: string) => void;
  onCollectionChanged?: () => void;
};

export function KoleksiMediaModal({
  open,
  onClose,
  projectId,
  selectedImageUrl,
  allowVideoReplace = true,
  defaultTab,
  onSelectImage,
  onInsertVideoHtml,
  onCollectionChanged,
}: KoleksiMediaModalProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<ModalTab>(
    defaultTab ?? (allowVideoReplace && selectedImageUrl ? "video" : "gallery"),
  );
  const [items, setItems] = useState<CustomerUploadedMedia[]>([]);
  const [folders, setFolders] = useState<string[]>(["Umum", "Logo", "Hero", "Produk", "Video"]);
  const [summary, setSummary] = useState<MediaCollectionSummary | null>(null);
  const [aiQuota, setAiQuota] = useState<AiRoutingQuotaResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ tone: "info" | "success" | "error"; text: string } | null>(null);

  // Gallery filters
  const [typeFilter, setTypeFilter] = useState<"all" | "image" | "video" | "ai" | "link">("all");
  const [folderFilter, setFolderFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Video Responsive tab
  const [videoInput, setVideoInput] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [saveLinkToCollection, setSaveLinkToCollection] = useState(true);
  const [savingVideo, setSavingVideo] = useState(false);
  const [videoOptions, setVideoOptions] = useState<VideoPlayerOptions>({
    loop: true,
    autoplay: false,
    muted: false,
    controls: true,
    aspectRatio: "16:9",
  });

  // Upload tab
  const [uploadFolder, setUploadFolder] = useState("Umum");
  const [uploadLabel, setUploadLabel] = useState("");
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // AI tab
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiRatio, setAiRatio] = useState<"16:9" | "1:1" | "4:3">("16:9");
  const [generatingAi, setGeneratingAi] = useState(false);
  const [generatedPreview, setGeneratedPreview] = useState<string | null>(null);

  // URL tab
  const [externalImageUrl, setExternalImageUrl] = useState("");

  const loadCollection = useCallback(async () => {
    setLoading(true);
    try {
      const [col, q] = await Promise.all([
        fetchMediaCollection({ limit: 150 }),
        fetchAiRoutingQuota().catch(() => null),
      ]);
      setItems(col.data);
      setFolders(col.folders);
      setSummary(col.summary);
      if (q) setAiQuota(q);
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memuatkan Koleksi Media.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.showModal();
      setNotice(null);
      setActiveTab(defaultTab ?? "gallery");
      void loadCollection();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, defaultTab, loadCollection]);

  const parsedVideo = useMemo(() => parseVideoSource(videoInput), [videoInput]);

  useEffect(() => {
    if (parsedVideo?.suggestedAspectRatio === "9:16") {
      setVideoOptions((prev) =>
        prev.aspectRatio === "16:9" ? { ...prev, aspectRatio: "9:16" } : prev,
      );
    }
  }, [parsedVideo?.suggestedAspectRatio]);

  const filteredItems = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const mType = item.media_type ?? "image";
      const src = item.source ?? "upload";
      if (!allowVideoReplace && mType !== "image") return false;
      if (typeFilter === "image" && mType !== "image") return false;
      if (typeFilter === "video" && mType !== "video") return false;
      if (typeFilter === "link" && mType !== "video_link") return false;
      if (typeFilter === "ai" && src !== "ai_generated") return false;
      if (folderFilter !== "Semua" && (item.folder ?? "Umum") !== folderFilter) return false;
      if (needle) {
        const hay = `${item.label} ${item.folder ?? ""} ${item.video_provider ?? ""} ${item.public_url}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, allowVideoReplace, typeFilter, folderFilter, searchQuery]);

  const videoLibraryItems = useMemo(
    () => items.filter((i) => i.media_type === "video" || i.media_type === "video_link"),
    [items],
  );

  const aiQuotaStats = useMemo(() => {
    if (!aiQuota) return null;
    const bucket = aiQuota.plan.image_quota_mode === "billing_cycle" ? "image_cycle" : "image_lifetime";
    const ledger = (aiQuota.ledgers ?? []).find((l) => l.bucket === bucket);
    const limit = aiQuota.plan.image_quota_limit;
    const used = (ledger?.used_count ?? 0) + (ledger?.reserved_count ?? 0);
    const remaining = ledger ? ledger.remaining : Math.max(0, limit - used);
    return { used, limit, remaining };
  }, [aiQuota]);

  const usagePercent = useMemo(() => {
    if (!summary?.quota_bytes || summary.quota_bytes <= 0) return 0;
    return Math.min(100, Math.round((summary.used_bytes / summary.quota_bytes) * 100));
  }, [summary]);

  async function handleFileUpload(file: File | undefined) {
    if (!file) return;
    const isVideoFile = file.type === "video/mp4" || file.type === "video/webm";
    if (isVideoFile && !allowVideoReplace) {
      setNotice({
        tone: "error",
        text: "Slot ini hanya menerima gambar (JPG, PNG, WebP). Untuk muat naik video, buka halaman Media Saya.",
      });
      return;
    }
    if (isVideoFile && summary && !summary.video_upload_allowed) {
      setNotice({
        tone: "error",
        text: "Muat naik video MP4/WebM tersedia untuk Pelan Grow, GOSME Suite (Pro) & Elite. Gunakan tab Video Responsif untuk tampal pautan YouTube/TikTok/FB.",
      });
      return;
    }
    if (isVideoFile && file.size > MAX_VIDEO_UPLOAD_BYTES) {
      setNotice({ tone: "error", text: "Saiz video melebihi had maksimum 25 MB." });
      return;
    }

    setUploading(true);
    setNotice({
      tone: "info",
      text: isVideoFile ? "Memuat naik video ke Cloudflare R2…" : "Mengoptimumkan & memuat naik gambar…",
    });

    try {
      const uploaded = await uploadCustomerMedia(
        file,
        projectId ?? undefined,
        uploadLabel.trim() || undefined,
        isVideoFile ? "Video" : uploadFolder,
      );
      setItems((prev) => [uploaded, ...prev]);
      onCollectionChanged?.();
      setUploadLabel("");

      if (isVideoFile && allowVideoReplace && onInsertVideoHtml) {
        setVideoInput(uploaded.public_url);
        setVideoTitle(uploaded.label);
        setActiveTab("video");
        setNotice({
          tone: "success",
          text: "Video berjaya dimuat naik ke R2! Semak tetapan pemain di bawah kemudian tekan 'Tukar kepada Pemain Video'.",
        });
      } else {
        onSelectImage(uploaded.public_url, uploaded.label);
        onClose();
      }
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal memuat naik media.",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleApplyVideoReplace(event: FormEvent) {
    event.preventDefault();
    if (!parsedVideo || !onInsertVideoHtml) {
      setNotice({
        tone: "error",
        text: "Sila masukkan pautan video HTTPS yang sah (YouTube, TikTok, Facebook Video, Vimeo, atau assets.gosme.my).",
      });
      return;
    }

    setSavingVideo(true);
    setNotice(null);
    try {
      const existsAlready = items.some((i) => i.public_url === parsedVideo.publicUrl);
      if (saveLinkToCollection && !parsedVideo.isDirectFile && !existsAlready) {
        const saved = await saveMediaVideoLink({
          url: parsedVideo.publicUrl,
          label: videoTitle.trim() || `Video ${parsedVideo.providerLabel}`,
          folder: "Video",
          project_id: projectId ?? undefined,
        });
        setItems((prev) => [saved, ...prev]);
        onCollectionChanged?.();
      }

      const html = buildResponsiveVideoHtml(
        parsedVideo,
        videoOptions,
        videoTitle.trim() || `Video ${parsedVideo.providerLabel}`,
      );
      onInsertVideoHtml(html);
      onClose();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menukar gambar kepada pemain video.",
      });
    } finally {
      setSavingVideo(false);
    }
  }

  async function handleGenerateAi(event: FormEvent) {
    event.preventDefault();
    const prompt = aiPrompt.trim();
    if (!prompt || !projectId) return;

    setGeneratingAi(true);
    setGeneratedPreview(null);
    setNotice({ tone: "info", text: "Menjana gambar AI…" });

    try {
      const assetId = `koleksi-${Date.now().toString(36)}`;
      const res = await dispatchAiImageGeneration({
        idempotency_key: `koleksi-${projectId}-${assetId}`,
        website_id: projectId,
        asset_id: assetId,
        prompt_en: prompt,
        aspect_ratio: aiRatio,
      });
      if (!res.job_id) {
        throw new Error(res.message ?? "Gagal memulakan penjanaan imej AI.");
      }

      let finalUrl: string | null = null;
      for (let attempt = 0; attempt < 36; attempt += 1) {
        const job = await fetchAiRoutingJob(res.job_id);
        if (job.status === "succeeded") {
          finalUrl = job.generated_images?.[0]?.public_url ?? null;
          break;
        }
        if (job.status === "failed" || job.status === "timed_out") {
          throw new Error(job.error_message || "Penjanaan gambar AI gagal.");
        }
        await new Promise((resolve) => window.setTimeout(resolve, 2500));
      }

      if (!finalUrl) {
        throw new Error("Tamat masa menunggu gambar AI. Semak semula tab Koleksi Saya sebentar lagi.");
      }

      setGeneratedPreview(finalUrl);
      await loadCollection();
      onCollectionChanged?.();
      setNotice({ tone: "success", text: "Gambar AI berjaya dijana & disimpan ke Koleksi Media!" });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menjana gambar AI.",
      });
    } finally {
      setGeneratingAi(false);
    }
  }

  const tabs: ReadonlyArray<{ id: ModalTab; label: string; icon: typeof ImageIcon; show: boolean }> = [
    { id: "gallery", label: "Koleksi Saya", icon: FolderOpen, show: true },
    { id: "video", label: "Video Responsif", icon: Film, show: allowVideoReplace },
    { id: "upload", label: "Muat Naik", icon: Upload, show: true },
    { id: "ai", label: "Jana AI", icon: Sparkles, show: Boolean(projectId) },
    { id: "url", label: "URL Imej", icon: Link2, show: true },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[min(96vw,56rem)] max-h-[90vh] overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white p-0 text-[#111827] shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90vh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E3DC] bg-[#FAF9F6] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0F6B54] text-white shadow-xs">
              <ImageIcon size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-base font-bold text-[#111827]">
                Koleksi Media
              </h2>
              <p className="truncate text-xs text-[#64748B]">
                {allowVideoReplace
                  ? "Tukar gambar, masukkan pautan video (YouTube / TikTok / FB), atau urus aset visual anda."
                  : "Pilih, muat naik atau jana gambar untuk terus digunakan."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Koleksi Media"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full border border-[#E5E3DC] bg-white text-[#64748B] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Icon Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E3DC] bg-white px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs
              .filter((t) => t.show)
              .map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setNotice(null);
                    }}
                    className={cx(
                      "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition",
                      active
                        ? "bg-[#0F6B54] text-white shadow-xs"
                        : "border border-[#E5E7EB] bg-[#F8F9FA] text-[#374151] hover:border-[#0F6B54]/40 hover:bg-[#E8F3EF] hover:text-[#0F6B54]",
                    )}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
          </div>

          {summary ? (
            <div className="hidden items-center gap-2 text-[11px] text-[#64748B] sm:flex">
              <span>
                {formatMediaBytes(summary.used_bytes)}
                {summary.quota_bytes ? ` / ${formatMediaBytes(summary.quota_bytes)}` : " (Custom)"}
              </span>
              {summary.quota_bytes ? (
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E5E7EB]">
                  <div
                    className="h-full rounded-full bg-[#0F6B54]"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Notice banner */}
        {notice ? (
          <div
            role="status"
            className={cx(
              "mx-5 mt-3 rounded-xl border px-3 py-2 text-xs font-medium",
              notice.tone === "success" && "border-[#0F6B54]/30 bg-[#E8F3EF] text-[#0F6B54]",
              notice.tone === "error" && "border-rose-200 bg-rose-50 text-rose-700",
              notice.tone === "info" && "border-sky-200 bg-sky-50 text-sky-800",
            )}
          >
            {notice.text}
          </div>
        ) : null}

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {/* TAB 1: KOLEKSI SAYA */}
          {activeTab === "gallery" ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "Semua", show: true },
                      { id: "image", label: "Gambar", show: true },
                      { id: "ai", label: "Janaan AI", show: true },
                      { id: "video", label: "Video R2", show: allowVideoReplace },
                      { id: "link", label: "Pautan Video", show: allowVideoReplace },
                    ] as const
                  )
                    .filter((t) => t.show)
                    .map((pill) => (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => setTypeFilter(pill.id)}
                        className={cx(
                          "cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition",
                          typeFilter === pill.id
                            ? "bg-[#111827] text-white"
                            : "bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]",
                        )}
                      >
                        {pill.label}
                      </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-52">
                  <Search
                    size={13}
                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9CA3AF]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari media…"
                    className="h-8 w-full rounded-full border border-[#E5E7EB] bg-[#F8F9FA] pr-3 pl-8 text-xs focus:border-[#0F6B54] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {["Semua", ...folders].map((folder) => (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setFolderFilter(folder)}
                    className={cx(
                      "cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-medium transition",
                      folderFilter === folder
                        ? "border-[#0F6B54] bg-[#E8F3EF] text-[#0F6B54]"
                        : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#CBD5E1]",
                    )}
                  >
                    {folder}
                  </button>
                ))}
              </div>

              {loading && filteredItems.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-sm text-[#64748B]">
                  <Loader2 size={18} className="mr-2 animate-spin text-[#0F6B54]" />
                  Memuatkan Koleksi Media…
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8F9FA] px-6 py-12 text-center">
                  <ImageIcon size={28} className="mx-auto text-[#9CA3AF]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-semibold text-[#111827]">Tiada media sepadan</p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Muat naik gambar/video baharu atau jana imej dengan AI.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("upload")}
                    className="mt-3 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white hover:bg-[#095640]"
                  >
                    <Upload size={12} /> Muat Naik Sekarang
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filteredItems.map((item) => {
                    const isVideo = item.media_type === "video";
                    const isLink = item.media_type === "video_link";
                    const isAi = item.source === "ai_generated";

                    return (
                      <button
                        key={`${item.origin ?? "up"}-${item.id}`}
                        type="button"
                        onClick={() => {
                          if (isVideo || isLink) {
                            setVideoInput(item.public_url);
                            setVideoTitle(item.label);
                            setActiveTab("video");
                            return;
                          }
                          onSelectImage(item.public_url, item.label);
                          onClose();
                        }}
                        className="group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-left transition hover:border-[#0F6B54] hover:shadow-md"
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
                            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-3 text-center text-white">
                              <Video size={26} className="text-[#34D399]" aria-hidden="true" />
                              <span className="mt-1.5 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase">
                                {item.video_provider ?? "Video"}
                              </span>
                            </div>
                          ) : (
                            <img
                              src={item.public_url}
                              alt={item.label}
                              loading="lazy"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          )}

                          <span
                            className={cx(
                              "absolute top-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs",
                              isAi
                                ? "bg-[#0F6B54]"
                                : isVideo
                                  ? "bg-indigo-600"
                                  : isLink
                                    ? "bg-rose-600"
                                    : "bg-black/65",
                            )}
                          >
                            {isAi ? "AI" : isVideo ? "MP4" : isLink ? "Pautan" : "Muat Naik"}
                          </span>
                        </div>

                        <div className="p-2">
                          <p className="truncate text-[11px] font-semibold text-[#111827]">
                            {item.label}
                          </p>
                          <p className="truncate text-[10px] text-[#64748B]">
                            {item.folder ?? "Umum"}
                            {item.size_bytes > 0 ? ` · ${formatMediaBytes(item.size_bytes)}` : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* TAB 2: VIDEO RESPONSIF */}
          {activeTab === "video" && allowVideoReplace ? (
            <form onSubmit={(e) => void handleApplyVideoReplace(e)} className="space-y-4">
              {selectedImageUrl ? (
                <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3">
                  <img
                    src={selectedImageUrl}
                    alt="Gambar asal elemen dipilih"
                    className="size-14 shrink-0 rounded-lg border border-[#E5E7EB] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold tracking-wider text-[#64748B] uppercase">
                      GAMBAR ASAL ELEMEN DIPILIH
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[#374151]">
                      {selectedImageUrl}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                  <Film size={14} aria-hidden="true" />
                  Tukar Gambar Menjadi Pemain Video Responsif
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-rose-700">
                  Sistem secara automatik mengesan dan menukar pautan <strong>Cloudflare R2 (MP4/WebM)</strong>,{" "}
                  <strong>YouTube</strong>, <strong>TikTok</strong>, <strong>Facebook Video</strong> atau{" "}
                  <strong>Vimeo</strong> kepada pemain responsif.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#111827]">
                  Masukkan Pautan Video R2 / URL Video / Kod Embed
                </label>
                <textarea
                  rows={2}
                  value={videoInput}
                  onChange={(e) => setVideoInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... atau pautan TikTok / Facebook / assets.gosme.my/...mp4 atau tampal kod <iframe>"
                  className="w-full rounded-xl border border-[#D1D5DB] bg-white px-3 py-2 text-xs text-[#111827] focus:border-[#0F6B54] focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-medium text-[#64748B]">Sumber disokong:</span>
                  <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    YouTube
                  </span>
                  <span className="rounded-full bg-[#111827] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    TikTok
                  </span>
                  <span className="rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Facebook
                  </span>
                  <span className="rounded-full bg-[#0F6B54] px-2.5 py-0.5 text-[10px] font-bold text-white">
                    R2 MP4/WebM
                  </span>
                </div>
              </div>

              {videoLibraryItems.length > 0 ? (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold text-[#64748B]">
                    Atau pilih video tersimpan dari Koleksi Media:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {videoLibraryItems.slice(0, 8).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setVideoInput(v.public_url);
                          setVideoTitle(v.label);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E5E7EB] bg-[#F8F9FA] px-2.5 py-1 text-[11px] font-medium text-[#111827] hover:border-[#0F6B54] hover:bg-[#E8F3EF]"
                      >
                        <Video size={11} className="text-[#0F6B54]" />
                        <span className="max-w-[160px] truncate">{v.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                    Tajuk / Label Video
                  </label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="cth. Video Promo Raya 2027"
                    className="h-9 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                    Nisbah Paparan Video
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(["16:9", "9:16", "1:1", "4:3"] as VideoAspectRatio[]).map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() => setVideoOptions((prev) => ({ ...prev, aspectRatio: ratio }))}
                        className={cx(
                          "h-9 cursor-pointer rounded-xl border text-xs font-bold transition",
                          videoOptions.aspectRatio === ratio
                            ? "border-[#0F6B54] bg-[#E8F3EF] text-[#0F6B54]"
                            : "border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#CBD5E1]",
                        )}
                      >
                        {ratio}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3.5">
                <p className="mb-2 text-[11px] font-bold text-[#111827]">Tetapan Pemain Video</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(
                    [
                      { key: "loop", label: "Ulang (Loop)" },
                      { key: "autoplay", label: "Autoplay" },
                      { key: "muted", label: "Senyap (Mute)" },
                      { key: "controls", label: "Papar Kawalan" },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-2 text-xs font-medium text-[#111827]"
                    >
                      <input
                        type="checkbox"
                        checked={videoOptions[opt.key]}
                        onChange={(e) =>
                          setVideoOptions((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                        }
                        className="size-3.5 accent-[#0F6B54]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
                {videoOptions.autoplay ? (
                  <p className="mt-2 text-[10px] text-[#64748B]">
                    Nota: Pelayar moden menetapkan autoplay bermula dalam keadaan senyap (mute).
                  </p>
                ) : null}
              </div>

              {parsedVideo ? (
                <div className="space-y-2 rounded-xl border border-[#0F6B54]/30 bg-[#E8F3EF]/40 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-[#0F6B54]">
                      <Check size={14} /> Dikesan: {parsedVideo.providerLabel}
                    </span>
                    <span className="font-mono text-[10px] text-[#475569]">
                      Nisbah {videoOptions.aspectRatio}
                    </span>
                  </div>
                  <div
                    className={cx(
                      "mx-auto overflow-hidden rounded-xl bg-slate-900",
                      videoOptions.aspectRatio === "9:16" ? "max-w-[220px]" : "max-w-[440px]",
                    )}
                    style={{
                      aspectRatio:
                        videoOptions.aspectRatio === "9:16"
                          ? "9 / 16"
                          : videoOptions.aspectRatio === "1:1"
                            ? "1 / 1"
                            : videoOptions.aspectRatio === "4:3"
                              ? "4 / 3"
                              : "16 / 9",
                    }}
                  >
                    {parsedVideo.isDirectFile ? (
                      <video
                        src={parsedVideo.publicUrl}
                        controls={videoOptions.controls}
                        loop={videoOptions.loop}
                        muted={videoOptions.muted || videoOptions.autoplay}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <iframe
                        src={buildVideoEmbedUrl(parsedVideo, { ...videoOptions, autoplay: false })}
                        title="Pratonton Video"
                        className="h-full w-full border-0"
                        allow="clipboard-write; encrypted-media; picture-in-picture"
                      />
                    )}
                  </div>
                </div>
              ) : videoInput.trim() ? (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  Pautan belum dikenali. Pastikan anda menggunakan URL HTTPS daripada YouTube, TikTok, Facebook Video, Vimeo, atau Cloudflare R2 (`assets.gosme.my`).
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {!parsedVideo?.isDirectFile ? (
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#374151]">
                    <input
                      type="checkbox"
                      checked={saveLinkToCollection}
                      onChange={(e) => setSaveLinkToCollection(e.target.checked)}
                      className="size-3.5 accent-[#0F6B54]"
                    />
                    Simpan ke Koleksi Media untuk kegunaan semula
                  </label>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={!parsedVideo || savingVideo}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white transition hover:bg-[#095640] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingVideo ? <Loader2 size={14} className="animate-spin" /> : <Film size={14} />}
                  Tukar kepada Pemain Video
                </button>
              </div>
            </form>
          ) : null}

          {/* TAB 3: MUAT NAIK */}
          {activeTab === "upload" ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                    Folder Maya
                  </label>
                  <select
                    value={uploadFolder}
                    onChange={(e) => setUploadFolder(e.target.value)}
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
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-[#374151]">
                    Label / Alt Text (Pilihan)
                  </label>
                  <input
                    type="text"
                    value={uploadLabel}
                    onChange={(e) => setUploadLabel(e.target.value)}
                    placeholder="cth. Banner Promo Pembukaan"
                    className="h-9 w-full rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
                  />
                </div>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  void handleFileUpload(e.dataTransfer.files?.[0]);
                }}
                className={cx(
                  "flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition",
                  dragActive
                    ? "border-[#0F6B54] bg-[#E8F3EF]"
                    : "border-[#CBD5E1] bg-[#F8F9FA] hover:border-[#0F6B54]/60",
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={
                    allowVideoReplace && (summary?.video_upload_allowed ?? false)
                      ? "image/jpeg,image/png,image/webp,video/mp4,video/webm"
                      : "image/jpeg,image/png,image/webp"
                  }
                  className="hidden"
                  onChange={(e) => void handleFileUpload(e.target.files?.[0])}
                />
                <div className="grid size-12 place-items-center rounded-2xl bg-[#E8F3EF] text-[#0F6B54]">
                  {uploading ? <Loader2 size={22} className="animate-spin" /> : <Upload size={22} />}
                </div>
                <p className="mt-3 text-sm font-bold text-[#111827]">
                  {uploading ? "Sedang memuat naik ke Cloudflare R2…" : "Seret & lepaskan fail di sini"}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {allowVideoReplace && summary?.video_upload_allowed
                    ? "Gambar (JPG, PNG, WebP maks 5 MB) atau Video (MP4, WebM maks 25 MB)"
                    : "Gambar (JPG, PNG, WebP maks 5 MB — dioptimumkan automatik)"}
                </p>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white transition hover:bg-[#095640] disabled:opacity-50"
                >
                  <Upload size={13} /> Pilih Fail
                </button>
              </div>

              {summary && !summary.video_upload_allowed ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                  <span>
                    Muat naik fail video (MP4/WebM) ke R2 dibuka untuk pelan{" "}
                    <strong>Grow, GOSME Suite (Pro) &amp; Elite</strong>. Pelan Starter masih boleh
                    menggunakan pautan YouTube, TikTok &amp; Facebook secara percuma.
                  </span>
                  <Link
                    to="/studio/langganan"
                    onClick={onClose}
                    className="font-bold underline hover:text-amber-950"
                  >
                    Naik Taraf
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* TAB 4: JANA GAMBAR AI */}
          {activeTab === "ai" && projectId ? (
            <form onSubmit={(e) => void handleGenerateAi(e)} className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#111827]">Jana Gambar AI &amp; Simpan ke Koleksi</p>
                {aiQuotaStats ? (
                  <span className="rounded-full bg-[#E8F3EF] px-2.5 py-0.5 text-[11px] font-bold text-[#0F6B54]">
                    Baki: {aiQuotaStats.remaining} / {aiQuotaStats.limit}
                  </span>
                ) : null}
              </div>

              <textarea
                rows={3}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Cth: Hidangan nasi lemak ayam berempah di atas meja kayu Malaysia, pencahayaan semula jadi, fotografi komersial, tiada teks"
                className="w-full rounded-xl border border-[#D1D5DB] px-3.5 py-2.5 text-xs text-[#111827] focus:border-[#0F6B54] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(["16:9", "4:3", "1:1"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setAiRatio(r)}
                      className={cx(
                        "h-8 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition",
                        aiRatio === r
                          ? "border-[#0F6B54] bg-[#E8F3EF] text-[#0F6B54]"
                          : "border-[#E5E7EB] bg-white text-[#64748B]",
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={
                    generatingAi ||
                    !aiPrompt.trim() ||
                    (aiQuotaStats !== null && aiQuotaStats.remaining <= 0)
                  }
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white transition hover:bg-[#095640] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {generatingAi ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                  {generatingAi ? "Menjana…" : "Jana Gambar AI"}
                </button>
              </div>

              {generatedPreview ? (
                <div className="space-y-3 rounded-xl border border-[#0F6B54]/30 bg-[#E8F3EF]/40 p-3">
                  <img
                    src={generatedPreview}
                    alt="Hasil janaan AI"
                    className="mx-auto max-h-64 rounded-xl border border-[#E5E7EB] object-contain"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectImage(generatedPreview, aiPrompt.trim().slice(0, 80));
                        onClose();
                      }}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0F6B54] px-4 text-xs font-bold text-white hover:bg-[#095640]"
                    >
                      <Check size={14} /> Guna Gambar Ini
                    </button>
                  </div>
                </div>
              ) : null}
            </form>
          ) : null}

          {/* TAB 5: URL IMEJ */}
          {activeTab === "url" ? (
            <div className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = externalImageUrl.trim();
                  if (!trimmed) return;
                  onSelectImage(trimmed);
                  setExternalImageUrl("");
                  onClose();
                }}
                className="space-y-3"
              >
                <label className="block text-xs font-bold text-[#111827]">
                  Tampal URL Gambar Luaran
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    required
                    value={externalImageUrl}
                    onChange={(e) => setExternalImageUrl(e.target.value)}
                    placeholder="https://.../gambar.webp"
                    className="h-10 flex-1 rounded-xl border border-[#D1D5DB] px-3 text-xs focus:border-[#0F6B54] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-[#0F6B54] px-5 text-xs font-bold text-white hover:bg-[#095640]"
                  >
                    Guna URL
                  </button>
                </div>
              </form>

              <div>
                <p className="mb-2 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                  Ilustrasi Pantas Industri
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {QUICK_MEDIA_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        onSelectImage(preset.url, preset.label);
                        onClose();
                      }}
                      className="cursor-pointer overflow-hidden rounded-xl border border-[#E5E7EB] bg-white text-left transition hover:border-[#0F6B54]"
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <p className="truncate px-2 py-1.5 text-[11px] font-semibold text-[#111827]">
                        {preset.label}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
