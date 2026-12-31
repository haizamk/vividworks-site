import { CheckCircle2, FolderOpen, Image as ImageIcon, Loader2, Sparkles, Wand2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { KoleksiMediaModal } from "../../components/studio/KoleksiMediaModal.tsx";
import {
  dispatchAiImageGeneration,
  fetchAiRoutingJob,
  type AiQuotaLedgerSummary,
  type AiRoutingQuotaResponse,
} from "../../lib/aiRoutingApi.ts";
import { cx } from "../../lib/cx.ts";

export type SuiteImageSlot = "logo" | "hero" | "product";

type StylePreset = {
  id: string;
  label: string;
  promptSuffix: string;
};

const SLOT_CONFIG: Record<
  SuiteImageSlot,
  {
    title: string;
    placeholder: string;
    defaultAspect: "1:1" | "16:9" | "4:3";
    aspectOptions: ReadonlyArray<{ value: "1:1" | "16:9" | "4:3"; label: string }>;
    presets: ReadonlyArray<StylePreset>;
  }
> = {
  logo: {
    title: "Jana Logo dengan AI",
    placeholder: "cth. Pasar Segar Khairul — kedai runcit sayur & buah segar Malaysia",
    defaultAspect: "1:1",
    aspectOptions: [{ value: "1:1", label: "1:1 (Segi Empat)" }],
    presets: [
      {
        id: "minimal",
        label: "Minimalis Moden",
        promptSuffix:
          "clean minimalist flat vector brand logo emblem icon on pure solid white background, crisp geometric silhouette, modern commercial brand identity, no mockups, no watermarks, no random gibberish text",
      },
      {
        id: "badge",
        label: "Ikon Lencana",
        promptSuffix:
          "modern rounded emblem badge icon symbol logo centered on clean white background, crisp professional SME store mark, high contrast vector style, no watermarks, no garbled text",
      },
      {
        id: "luxury",
        label: "Mewah & Bersih",
        promptSuffix:
          "refined boutique luxury monogram symbol logo mark on pure white background, clean balanced lines, timeless commercial branding, no mockups, no watermarks, no text",
      },
    ],
  },
  hero: {
    title: "Jana Banner Hero dengan AI",
    placeholder: "cth. Barangan runcit segar, sayur hijau, buah-buahan & keperluan dapur",
    defaultAspect: "16:9",
    aspectOptions: [
      { value: "16:9", label: "16:9 (Banner Lebar)" },
      { value: "4:3", label: "4:3 (Sederhana)" },
    ],
    presets: [
      {
        id: "fresh",
        label: "Cerah & Segar",
        promptSuffix:
          "bright natural daylight wide commercial hero banner photograph, clean airy editorial styling, high resolution crisp details, no text, no logos, no watermarks",
      },
      {
        id: "editorial",
        label: "Editorial Moden",
        promptSuffix:
          "modern magazine-grade wide commercial banner photography, warm balanced studio lighting, inviting composition with clean negative space, no text, no logos, no watermarks",
      },
      {
        id: "premium",
        label: "Premium Gelap",
        promptSuffix:
          "moody premium dark studio wide hero photography, dramatic directional softbox lighting, rich textures and luxury aesthetic, no text, no logos, no watermarks",
      },
    ],
  },
  product: {
    title: "Jana Gambar Produk dengan AI",
    placeholder: "cth. Ayam segar organik dalam bekas bersih di atas meja dapur",
    defaultAspect: "4:3",
    aspectOptions: [
      { value: "4:3", label: "4:3 (Kad Produk)" },
      { value: "1:1", label: "1:1 (Segi Empat)" },
    ],
    presets: [
      {
        id: "studio",
        label: "Studio Bersih",
        promptSuffix:
          "clean commercial e-commerce product photography on soft neutral light studio background, sharp focus, appetizing realistic lighting, centered framing, no text, no watermarks, no logos",
      },
      {
        id: "lifestyle",
        label: "Gaya Hidup",
        promptSuffix:
          "authentic Malaysian lifestyle product photography on warm wooden tabletop with natural sunlight and subtle depth of field, high clarity commercial shot, no text, no watermarks",
      },
      {
        id: "bright",
        label: "Latar Cerah",
        promptSuffix:
          "ultra crisp bright high-key product shot for online store catalog, clean white surface, soft natural shadows, accurate colors, no text, no labels, no watermarks",
      },
    ],
  },
};

function findImageLedger(quota: AiRoutingQuotaResponse | null): AiQuotaLedgerSummary | null {
  if (!quota) return null;
  const bucket =
    quota.plan.image_quota_mode === "billing_cycle" ? "image_cycle" : "image_lifetime";
  return (quota.ledgers ?? []).find((l) => l.bucket === bucket) ?? null;
}

export function computeAiImageQuotaStats(quota: AiRoutingQuotaResponse | null) {
  if (!quota) return null;
  const ledger = findImageLedger(quota);
  const limit = quota.plan.image_quota_limit;
  const used = (ledger?.used_count ?? 0) + (ledger?.reserved_count ?? 0);
  const remaining = ledger ? ledger.remaining : Math.max(0, limit - used);
  const isMonthly = quota.plan.image_quota_mode === "billing_cycle";
  return { used, limit, remaining, isMonthly };
}

function buildPromptEn(
  slot: SuiteImageSlot,
  subject: string,
  preset: StylePreset,
  brandColor?: string,
): string {
  const cleanSubject = subject.trim().slice(0, 600);
  const colorHint =
    slot === "logo" && brandColor && /^#[0-9a-fA-F]{6}$/.test(brandColor.trim())
      ? `, primary brand color ${brandColor.trim().toUpperCase()}`
      : "";
  return `Subject: ${cleanSubject}${colorHint}. Style: ${preset.promptSuffix}.`;
}

export type SuiteAiImageButtonProps = {
  slot: SuiteImageSlot;
  projectId: string;
  defaultSubject: string;
  brandColor?: string;
  quota: AiRoutingQuotaResponse | null;
  onQuotaRefresh: () => Promise<void>;
  onSelectImage: (url: string) => void;
  label?: string;
  disabled?: boolean;
};

export function SuiteAiImageButton({
  slot,
  projectId,
  defaultSubject,
  brandColor,
  quota,
  onQuotaRefresh,
  onSelectImage,
  label = "Jana AI",
  disabled = false,
}: SuiteAiImageButtonProps) {
  const [open, setOpen] = useState(false);
  const [koleksiOpen, setKoleksiOpen] = useState(false);

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={disabled || !projectId}
        onClick={() => setOpen(true)}
        className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-r from-[#0F6B54] to-[#0B9E78] px-2.5 text-[11px] font-bold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles size={11} aria-hidden="true" />
        <span>{label}</span>
      </button>

      <button
        type="button"
        disabled={disabled}
        onClick={() => setKoleksiOpen(true)}
        className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#0F6B54]/40 bg-[#E8F3EF] px-2.5 text-[11px] font-bold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FolderOpen size={11} aria-hidden="true" />
        <span>Koleksi Media</span>
      </button>

      {open ? (
        <SuiteAiImageDialog
          open={open}
          slot={slot}
          projectId={projectId}
          defaultSubject={defaultSubject}
          brandColor={brandColor}
          quota={quota}
          onQuotaRefresh={onQuotaRefresh}
          onClose={() => setOpen(false)}
          onSelectImage={(url) => {
            onSelectImage(url);
            setOpen(false);
          }}
        />
      ) : null}

      {koleksiOpen ? (
        <KoleksiMediaModal
          open={koleksiOpen}
          onClose={() => setKoleksiOpen(false)}
          projectId={projectId}
          allowVideoReplace={false}
          onSelectImage={(url) => {
            onSelectImage(url);
            setKoleksiOpen(false);
          }}
        />
      ) : null}
    </span>
  );
}

type SuiteAiImageDialogProps = {
  open: boolean;
  slot: SuiteImageSlot;
  projectId: string;
  defaultSubject: string;
  brandColor?: string;
  quota: AiRoutingQuotaResponse | null;
  onQuotaRefresh: () => Promise<void>;
  onClose: () => void;
  onSelectImage: (url: string) => void;
};

function SuiteAiImageDialog({
  open,
  slot,
  projectId,
  defaultSubject,
  brandColor,
  quota,
  onQuotaRefresh,
  onClose,
  onSelectImage,
}: SuiteAiImageDialogProps) {
  const config = SLOT_CONFIG[slot];
  const titleId = useId();
  const promptId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mountedRef = useRef(true);

  const [subject, setSubject] = useState(defaultSubject);
  const [presetId, setPresetId] = useState(config.presets[0].id);
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "4:3">(config.defaultAspect);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    }
  }, [open]);

  const stats = useMemo(() => computeAiImageQuotaStats(quota), [quota]);
  const outOfQuota = stats !== null && stats.remaining <= 0;
  const activePreset = config.presets.find((p) => p.id === presetId) ?? config.presets[0];
  const recentImages = useMemo(
    () => (quota?.generated_images ?? []).slice(0, 8),
    [quota?.generated_images],
  );

  async function handleGenerate() {
    const clean = subject.trim();
    if (!clean) {
      setError("Sila masukkan huraian gambar yang ingin dijana.");
      return;
    }
    if (outOfQuota) {
      setError("Kuota gambar AI anda sudah habis bagi tempoh ini.");
      return;
    }

    setBusy(true);
    setError(null);
    setPreviewUrl(null);
    setStatusText("Menghantar arahan kepada AI…");

    const promptEn = buildPromptEn(slot, clean, activePreset, brandColor);
    const idempotencyKey = `suite-${slot}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const assetId = `suite-${slot}-${Date.now().toString(36)}`;

    try {
      const dispatch = await dispatchAiImageGeneration({
        idempotency_key: idempotencyKey,
        website_id: projectId,
        asset_id: assetId,
        prompt_en: promptEn,
        aspect_ratio: aspectRatio,
      });

      if (!dispatch.ok || !dispatch.job_id) {
        setError(dispatch.message || "Gagal memulakan penjanaan imej AI.");
        setBusy(false);
        return;
      }

      setStatusText("Menjana imej AI… (~10–25 saat)");
      const maxAttempts = 36;
      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, attempt === 0 ? 800 : 2500));
        if (!mountedRef.current) return;

        const job = await fetchAiRoutingJob(dispatch.job_id);
        if (job.status === "succeeded") {
          const url = job.generated_images?.[0]?.public_url ?? null;
          if (url) {
            setPreviewUrl(url);
            setStatusText("Imej berjaya dijana! Klik 'Guna Imej Ini' untuk memasang.");
          } else {
            setError("Imej siap tetapi pautan gagal ditemui. Cuba lihat galeri di bawah.");
          }
          await onQuotaRefresh();
          setBusy(false);
          return;
        }
        if (job.status === "failed" || job.status === "timed_out") {
          setError(
            job.error_message ||
              "Penjanaan gagal atau tamat masa. Kuota anda tidak ditolak dan telah dilepaskan semula.",
          );
          await onQuotaRefresh();
          setBusy(false);
          return;
        }
      }

      setError("Penjanaan masih diproses di pelayan. Sila semak semula sebentar lagi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menjana imej AI.");
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !busy) onClose();
      }}
      className="m-auto w-[min(94vw,34rem)] rounded-2xl border border-[#D5E2DC] bg-white p-0 text-[#111827] shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90vh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E3DC] px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
              <Wand2 size={17} className="shrink-0 text-[#0F6B54]" aria-hidden="true" />
              <span>{config.title}</span>
            </h2>
            {stats ? (
              <p className="mt-1 text-xs text-[#6B7280]">
                Baki kuota:{" "}
                <strong
                  className={cx(
                    stats.remaining <= 0
                      ? "text-red-600"
                      : stats.remaining <= 10
                        ? "text-amber-600"
                        : "text-[#0F6B54]",
                  )}
                >
                  {stats.remaining} / {stats.limit}
                </strong>{" "}
                {stats.isMonthly ? "bulan ini" : "sepanjang hayat"}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Tutup dialog jana imej AI"
            onClick={onClose}
            disabled={busy}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-[#E5E3DC] text-[#6B7280] hover:bg-[#F5F4F0] hover:text-[#111827] disabled:opacity-50"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-w-0 grid-cols-1 gap-4 overflow-y-auto px-5 py-4">
          <div className="min-w-0 space-y-1.5">
            <label htmlFor={promptId} className="block text-xs font-bold text-[#374151]">
              Huraian Imej (Bahasa Melayu atau Inggeris)
            </label>
            <textarea
              id={promptId}
              rows={3}
              disabled={busy}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={config.placeholder}
              className="w-full rounded-xl border border-[#D4D4D8] bg-white px-3 py-2 text-xs leading-5 focus:border-[#0F6B54] focus:outline-none disabled:bg-[#F4F4F5]"
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <span className="block text-xs font-bold text-[#374151]">Gaya Visual</span>
            <div className="flex flex-wrap gap-2">
              {config.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={busy}
                  onClick={() => setPresetId(p.id)}
                  className={cx(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                    presetId === p.id
                      ? "border-[#0F6B54] bg-[#E8F3EF] text-[#0F6B54]"
                      : "border-[#E5E3DC] bg-white text-[#52525B] hover:border-[#0F6B54]/40",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {config.aspectOptions.length > 1 ? (
            <div className="min-w-0 space-y-1.5">
              <span className="block text-xs font-bold text-[#374151]">Nisbah Gambar</span>
              <div className="flex flex-wrap gap-2">
                {config.aspectOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={busy}
                    onClick={() => setAspectRatio(opt.value)}
                    className={cx(
                      "cursor-pointer rounded-full border px-3 py-1 text-[11px] font-semibold",
                      aspectRatio === opt.value
                        ? "border-[#0F6B54] bg-[#0F6B54] text-white"
                        : "border-[#E5E3DC] bg-white text-[#52525B]",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          {busy ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#D4ECDF] bg-[#EDF7F2] px-3.5 py-3 text-xs font-semibold text-[#0F3F30]">
              <Loader2 size={16} className="shrink-0 animate-spin text-[#0F6B54]" aria-hidden="true" />
              <span>{statusText}</span>
            </div>
          ) : null}

          {previewUrl ? (
            <div className="space-y-2.5 rounded-xl border border-[#D4ECDF] bg-[#F4FBF8] p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F6B54]">
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{statusText || "Pratonton Imej AI"}</span>
              </div>
              <img
                src={previewUrl}
                alt="Pratonton imej dijana AI"
                className={cx(
                  "mx-auto max-h-56 rounded-xl border border-[#E5E3DC] bg-white object-contain",
                  slot === "hero" ? "w-full object-cover" : "",
                )}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSelectImage(previewUrl)}
                  className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#0F6B54] px-4 text-xs font-bold text-white hover:bg-[#095640]"
                >
                  <CheckCircle2 size={14} aria-hidden="true" />
                  Guna Imej Ini
                </button>
                <button
                  type="button"
                  disabled={busy || outOfQuota}
                  onClick={() => void handleGenerate()}
                  className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#0F6B54] bg-white px-4 text-xs font-bold text-[#0F6B54] hover:bg-[#E8F3EF] disabled:opacity-50"
                >
                  Jana Semula
                </button>
              </div>
            </div>
          ) : null}

          {/* Recent AI gallery reuse (zero extra quota!) */}
          {recentImages.length > 0 ? (
            <div className="min-w-0 space-y-2 border-t border-[#E5E3DC] pt-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#52525B]">
                <ImageIcon size={12} className="text-[#0F6B54]" aria-hidden="true" />
                <span>Guna semula imej AI sedia ada (0 kuota ditolak)</span>
              </p>
              <div className="grid grid-cols-4 gap-2">
                {recentImages.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    disabled={busy}
                    onClick={() => onSelectImage(img.public_url)}
                    title={img.prompt_en}
                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg border border-[#E5E3DC] bg-[#F4F4F5] hover:border-[#0F6B54]"
                  >
                    <img
                      src={img.public_url}
                      alt={img.alt_text || "Imej AI"}
                      loading="lazy"
                      className="size-full object-cover transition group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E3DC] px-5 py-3.5">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="h-9 cursor-pointer rounded-full border border-[#E5E3DC] bg-white px-4 text-xs font-semibold text-[#52525B] hover:bg-[#F5F4F0] disabled:opacity-50"
          >
            Tutup
          </button>
          <button
            type="button"
            disabled={busy || outOfQuota || !subject.trim()}
            onClick={() => void handleGenerate()}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0F6B54] to-[#0B9E78] px-5 text-xs font-bold text-white shadow-xs hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? (
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles size={13} aria-hidden="true" />
            )}
            <span>{previewUrl ? "Jana Versi Lain" : "Jana Sekarang"}</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
