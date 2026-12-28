import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { TemplateItem } from "../../data/templates.ts";
import { cx } from "../../lib/cx.ts";
import {
  MAX_GENERATION_DESCRIPTION_CHARS,
  WIZARD_BUTTON_SHAPES,
  WIZARD_COLOR_THEMES,
  WIZARD_FONT_STYLES,
  WIZARD_HEADER_ALIGNMENTS,
  WIZARD_SECTION_OPTIONS,
  WIZARD_VISUAL_STYLES,
  buildGenerationDescriptionFull,
  findCategoryByName,
  type WizardDraftState,
  type WizardStepIndex,
} from "../../lib/wizardDraft.ts";
import { WizardCard } from "./WizardFormControls.tsx";

export type Step5Phase = "review" | "generating" | "ready" | "error" | "render_error";

export type Step5StageIndex = 1 | 2 | 3 | 4 | 5;

const GENERATION_STAGES: readonly { stage: Step5StageIndex; label: string }[] = [
  { stage: 1, label: "Permintaan penjanaan website telah diterima." },
  { stage: 2, label: "AI sedang membina reka bentuk website berdasarkan maklumat perniagaan." },
  { stage: 3, label: "Struktur dan kandungan website sedang disediakan." },
  { stage: 4, label: "Website sedang diproses untuk paparan pratonton." },
  { stage: 5, label: "Website berjaya dijana!" },
];

export function StepReviewAndGenerate({
  draft,
  chosenTemplate,
  planCode,
  starterLimitReached,
  apiConfigured,
  logoPreviewUrl,
  productImageUrls,
  phase,
  activeStage,
  generationError,
  generationTimedOut,
  projectId,
  generationId,
  onJumpToStep,
  onEditSubdomain,
  onRetryGeneration,
  onRetryRender,
  onCheckStatus,
  onBackToReview,
  onOpenEditor,
  onSimulateDemoFailure,
}: {
  draft: WizardDraftState;
  chosenTemplate: TemplateItem;
  planCode: string;
  starterLimitReached: boolean;
  apiConfigured: boolean;
  logoPreviewUrl: string | null;
  productImageUrls: Record<string, string>;
  phase: Step5Phase;
  activeStage: Step5StageIndex;
  generationError: string | null;
  generationTimedOut: boolean;
  projectId: string | null;
  generationId: string | null;
  onJumpToStep: (step: WizardStepIndex) => void;
  onEditSubdomain: () => void;
  onRetryGeneration: () => void;
  onRetryRender: () => void;
  onCheckStatus: () => void;
  onBackToReview: () => void;
  onOpenEditor: () => void;
  onSimulateDemoFailure?: () => void;
}) {
  const selectedCategoryObj = findCategoryByName(draft.businessCategory);
  const displayCategory =
    draft.businessCategory === "Lain-lain" && draft.customCategory.trim()
      ? draft.customCategory.trim()
      : draft.businessCategory || "Belum dipilih";
  const displayBusinessName =
    selectedCategoryObj?.sampleTitle ?? (draft.businessName.trim() || "Dapur Warisan Selera");

  const colorTheme =
    WIZARD_COLOR_THEMES.find((c) => c.id === draft.colorTheme) ?? WIZARD_COLOR_THEMES[0]!;
  const fontStyle =
    WIZARD_FONT_STYLES.find((f) => f.id === draft.fontStyle) ?? WIZARD_FONT_STYLES[0]!;
  const visualStyle =
    WIZARD_VISUAL_STYLES.find((v) => v.id === draft.visualStyle) ?? WIZARD_VISUAL_STYLES[1]!;
  const buttonShape =
    WIZARD_BUTTON_SHAPES.find((b) => b.id === draft.buttonShape) ?? WIZARD_BUTTON_SHAPES[1]!;
  const headerAlign =
    WIZARD_HEADER_ALIGNMENTS.find((h) => h.id === draft.headerAlignment) ??
    WIZARD_HEADER_ALIGNMENTS[0]!;

  const activeSections = WIZARD_SECTION_OPTIONS.filter((opt) => draft.sections[opt.id]);

  const fullDescription = buildGenerationDescriptionFull(
    draft,
    chosenTemplate.name,
    chosenTemplate.category,
  );
  const descriptionTooLong = fullDescription.length > MAX_GENERATION_DESCRIPTION_CHARS;
  const missingCategory = !draft.businessCategory.trim();
  const missingSummary = !draft.servicesSummary.trim();
  const readyForGeneration =
    !starterLimitReached && !descriptionTooLong && !missingCategory && !missingSummary;

  const normalizedPlan = planCode.trim().toLowerCase();
  const planTitle =
    normalizedPlan === "grow"
      ? "Pakej Grow"
      : normalizedPlan === "pro"
        ? "Pakej Pro"
        : normalizedPlan === "elite"
          ? "Pakej Elite"
          : "Pakej Starter";

  const showUploadedLogo = Boolean(draft.showLogo && !draft.noLogo && logoPreviewUrl);

  return (
    <div className="space-y-4">
      {/* Top Hero Header */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <img
          src="/wizard/review-hero.svg"
          alt="Ilustrasi semakan akhir website"
          className="h-24 w-32 shrink-0 object-contain sm:h-28 sm:w-40"
        />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] sm:text-[1.85rem]">
            Semakan Akhir Website
          </h1>
          <p className="text-sm leading-relaxed text-[#52525B]">
            Semak maklumat dan pilihan reka bentuk sebelum menjana website.
          </p>
          {phase === "review" ? (
            readyForGeneration ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#CFE5DA] bg-[#EDF7F2] px-3 py-1.5 text-xs font-semibold text-[#0B7A5C]">
                <CheckCircle2 size={14} className="shrink-0" aria-hidden="true" />
                <span>Maklumat hampir lengkap — sedia untuk penjanaan.</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
                <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
                <span>
                  {starterLimitReached
                    ? "Had kuota 1 laman percuma Pakej Starter telah dicapai."
                    : descriptionTooLong
                      ? `Jumlah konteks melebihi had ${MAX_GENERATION_DESCRIPTION_CHARS} aksara (${fullDescription.length} aksara). Sila ringkaskan maklumat.`
                      : "Sila lengkapkan maklumat wajib sebelum menjana website."}
                </span>
              </div>
            )
          ) : null}
        </div>
      </div>

      {/* Generation In-Progress Panel */}
      {phase === "generating" ? (
        <WizardCard className="space-y-4 border-[#0B7A5C]/40 bg-[#FAFDFB] p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#E8F5EF] text-[#0B7A5C]">
              <Loader2 size={20} className="animate-spin" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#18181B]">
                Penjanaan Website AI Sedang Dijalankan
              </h2>
              <p className="text-xs text-[#52525B]">
                {!apiConfigured
                  ? "Mod Demo Tempatan: Simulasi status penjanaan tanpa kredit AI produksi."
                  : "Sila tunggu sebentar sementara sistem menyediakan dan merender laman web anda."}
              </p>
            </div>
          </div>

          <ol className="space-y-2.5 pt-1">
            {GENERATION_STAGES.map((item) => {
              const isDone = item.stage < activeStage;
              const isCurrent = item.stage === activeStage;
              return (
                <li
                  key={item.stage}
                  className={cx(
                    "flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition",
                    isDone
                      ? "border-[#CFE5DA] bg-[#EDF7F2]/60 font-semibold text-[#0B7A5C]"
                      : isCurrent
                        ? "border-[#0B7A5C] bg-white font-bold text-[#18181B] shadow-2xs"
                        : "border-[#EFECE6] bg-white/60 text-[#71717A]",
                  )}
                >
                  <span
                    className={cx(
                      "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold",
                      isDone
                        ? "bg-[#059669] text-white"
                        : isCurrent
                          ? "bg-[#0B7A5C] text-white"
                          : "bg-[#E5E3DC] text-[#52525B]",
                    )}
                  >
                    {isDone ? (
                      <Check size={11} strokeWidth={3} aria-hidden="true" />
                    ) : isCurrent ? (
                      <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                    ) : (
                      item.stage
                    )}
                  </span>
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ol>

          {generationTimedOut ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
              <span>
                Penjanaan mengambil masa sedikit lebih lama. Pelayan masih memproses permintaan anda.
              </span>
              <button
                type="button"
                onClick={onCheckStatus}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
              >
                <RefreshCw size={12} aria-hidden="true" />
                Semak Status Semula
              </button>
            </div>
          ) : null}
        </WizardCard>
      ) : null}

      {/* Generation Ready / Success Panel */}
      {phase === "ready" ? (
        <WizardCard className="space-y-4 border-[#0B7A5C] bg-[#EDF7F2]/45 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0B7A5C] text-white">
                <CheckCircle2 size={22} aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#18181B]">Website Berjaya Dijana!</h2>
                  {!apiConfigured ? (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                      Mod Demo Tempatan
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs text-[#52525B]">
                  Website telah berjaya disediakan berdasarkan maklumat dan pilihan reka bentuk.
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 rounded-xl border border-[#CFE5DA] bg-white p-3.5 text-xs sm:grid-cols-3">
            <div>
              <span className="text-[10px] font-semibold text-[#71717A] uppercase">
                Nama Perniagaan
              </span>
              <p className="mt-0.5 font-bold text-[#18181B]">{displayBusinessName}</p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-[#71717A] uppercase">Subdomain</span>
              <p className="mt-0.5 font-mono font-semibold text-[#52525B]">
                {draft.slug}.gosme.my
              </p>
              <p className="mt-0.5 text-[10px] text-[#71717A]">
                Aktif selepas diterbitkan di Editor.
              </p>
            </div>
            <div>
              <span className="text-[10px] font-semibold text-[#71717A] uppercase">Status</span>
              <p className="mt-0.5 font-bold text-[#059669]">
                Sedia untuk suntingan (belum diterbitkan)
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950">
            <strong>Langkah Seterusnya:</strong> Laman anda disimpan sebagai <strong>draf</strong>. Klik{" "}
            <strong>Buka di Editor GrapesJS</strong> untuk menyemak kandungan, kemudian klik{" "}
            <strong>Terbitkan</strong> supaya <span className="font-mono font-semibold">{draft.slug}.gosme.my</span>{" "}
            boleh dibuka secara awam.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onBackToReview}
              className="cursor-pointer rounded-xl border border-[#DDD9D0] bg-white px-4 py-2.5 text-xs font-semibold text-[#18181B] hover:bg-[#FAF9F6]"
            >
              Lihat Semakan Semula
            </button>
            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-[#059669]"
            >
              <ExternalLink size={15} aria-hidden="true" />
              Buka di Editor GrapesJS
            </button>
          </div>
          {projectId && generationId ? (
            <p className="text-[11px] text-[#52525B]">
              ID Projek: <span className="font-mono">{projectId}</span> · ID Penjanaan:{" "}
              <span className="font-mono">{generationId}</span>
            </p>
          ) : null}
        </WizardCard>
      ) : null}

      {/* Failure & Render Failure States */}
      {phase === "error" || phase === "render_error" ? (
        <WizardCard className="space-y-3 border-red-300 bg-red-50/70 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-red-900">
                {phase === "render_error"
                  ? "Gagal merender pratonton website."
                  : "Penjanaan website tidak berjaya diselesaikan."}
              </h2>
              <p className="text-xs text-red-800">
                {generationError ??
                  "Berlaku gangguan sementara semasa memproses permintaan anda. Sila cuba semula."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={phase === "render_error" ? onRetryRender : onRetryGeneration}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-bold text-white hover:bg-[#059669]"
            >
              <RefreshCw size={13} aria-hidden="true" />
              {phase === "render_error" ? "Cuba Render Semula" : "Cuba Semula"}
            </button>
            <button
              type="button"
              onClick={onBackToReview}
              className="cursor-pointer rounded-xl border border-[#DDD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#FAF9F6]"
            >
              Kembali ke Semakan
            </button>
          </div>
        </WizardCard>
      ) : null}

      {/* 1. Kad Ringkasan Identiti Perniagaan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)_auto]">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
              <ShieldCheck size={15} aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[#18181B]">Identiti Perniagaan</h2>
          </div>

          <div className="grid min-w-0 gap-3 sm:grid-cols-[auto_1fr_1fr_1fr] sm:items-center">
            {showUploadedLogo && logoPreviewUrl ? (
              <div className="flex h-12 w-20 items-center justify-center rounded-xl border border-[#DDD9D0] bg-[#FAF9F6] p-1.5">
                <img
                  src={logoPreviewUrl}
                  alt={displayBusinessName}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#DDD9D0] bg-[#FAF9F6] px-3">
                <Store size={15} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="truncate text-xs font-bold text-[#18181B]">
                  {displayBusinessName}
                </span>
              </div>
            )}

            <div className="min-w-0">
              <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                Nama Perniagaan
              </span>
              <p className="truncate text-xs font-bold text-[#18181B]">{displayBusinessName}</p>
            </div>

            <div className="min-w-0">
              <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                Kategori
              </span>
              <span className="mt-0.5 inline-flex rounded-lg bg-[#E8F5EF] px-2 py-0.5 text-[11px] font-bold text-[#0B7A5C]">
                {displayCategory}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                  Subdomain Website
                </span>
                <button
                  type="button"
                  onClick={onEditSubdomain}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold text-[#0B7A5C] transition hover:bg-[#EDF7F2]"
                >
                  <Pencil size={10} aria-hidden="true" />
                  Ubah
                </button>
              </div>
              <p className="flex items-center gap-1 truncate font-mono text-[11px] font-bold text-[#0B7A5C]">
                <Globe size={11} className="shrink-0" aria-hidden="true" />
                <span className="truncate">https://{draft.slug}.gosme.my</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpToStep(0)}
            className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-bold text-[#0B7A5C] transition hover:bg-[#EDF7F2]"
          >
            <Pencil size={12} aria-hidden="true" />
            Ubah
          </button>
        </div>
      </WizardCard>

      {/* 2. Kad Ringkasan Maklumat Perniagaan */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)_auto]">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
              <FileText size={15} aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[#18181B]">Maklumat Perniagaan</h2>
          </div>

          <div className="grid min-w-0 gap-4 sm:grid-cols-[1.2fr_1fr]">
            <div className="space-y-2 text-xs">
              <div>
                <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                  Tagline / Moto
                </span>
                <p className="font-semibold text-[#18181B]">
                  {draft.tagline.trim() || "Belum diisi"}
                </p>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                  Penerangan
                </span>
                <p className="leading-relaxed text-[#3F3F46]">
                  {draft.servicesSummary.trim() || "Belum diisi"}
                </p>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                  Lokasi
                </span>
                <p className="flex items-center gap-1 font-medium text-[#18181B]">
                  <MapPin size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                  <span>{draft.location.trim() || "Belum diisi"}</span>
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                Kelebihan Utama ({draft.sellingPoints.length})
              </span>
              {draft.sellingPoints.length > 0 ? (
                <ul className="space-y-1.5">
                  {draft.sellingPoints.map((pt, idx) => (
                    <li key={`${pt}-${idx}`} className="flex items-start gap-1.5 text-[#18181B]">
                      <CheckCircle2
                        size={13}
                        className="mt-0.5 shrink-0 text-[#059669]"
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#71717A]">Belum diisi</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpToStep(1)}
            className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-bold text-[#0B7A5C] transition hover:bg-[#EDF7F2]"
          >
            <Pencil size={12} aria-hidden="true" />
            Ubah
          </button>
        </div>
      </WizardCard>

      {/* 3. Kad Ringkasan Hubungan & WhatsApp */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)_auto]">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
              <MessageCircle size={15} aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[#18181B]">Hubungan &amp; WhatsApp</h2>
          </div>

          <div className="grid min-w-0 gap-4 sm:grid-cols-[1fr_1.1fr]">
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <Phone size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="text-[#71717A]">Telefon:</span>
                <span className="font-semibold text-[#18181B]">
                  {draft.officePhone.trim() || "Belum diisi"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="text-[#71717A]">E-mel:</span>
                <span className="truncate font-semibold text-[#18181B]">
                  {draft.contactEmail.trim() || "Belum diisi"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <MessageCircle size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="text-[#71717A]">WhatsApp:</span>
                {draft.whatsappOrderEnabled ? (
                  <>
                    <span className="rounded-md bg-[#059669] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      Diaktifkan
                    </span>
                    <span className="font-semibold text-[#18181B]">{draft.whatsappPhone}</span>
                  </>
                ) : (
                  <span className="rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-semibold text-[#52525B]">
                    Tidak diaktifkan
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Clock size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="text-[#71717A]">Waktu:</span>
                <span className="font-medium text-[#18181B]">
                  {draft.operatingHours.trim() || "Belum diisi"}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="block text-[10px] font-semibold text-[#71717A] uppercase">
                Produk / Perkhidmatan ({draft.products.length})
              </span>
              {draft.products.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {draft.products.slice(0, 6).map((prod) => (
                    <div
                      key={prod.id}
                      className="overflow-hidden rounded-lg border border-[#EFECE6] bg-[#FAF9F6] text-center"
                    >
                      <img
                        src={productImageUrls[prod.id] ?? chosenTemplate.image}
                        alt={prod.name}
                        className="aspect-[4/3] w-full object-cover"
                      />
                      <p className="truncate px-1 py-1 text-[10px] font-semibold text-[#18181B]">
                        {prod.name}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[#71717A]">Belum diisi</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpToStep(2)}
            className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-bold text-[#0B7A5C] transition hover:bg-[#EDF7F2]"
          >
            <Pencil size={12} aria-hidden="true" />
            Ubah
          </button>
        </div>
      </WizardCard>

      {/* 4. Kad Ringkasan Reka Bentuk Website */}
      <WizardCard className="p-4 sm:p-5">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)_auto]">
          <div className="flex items-center gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
              <Layers size={15} aria-hidden="true" />
            </span>
            <h2 className="text-sm font-bold text-[#18181B]">Reka Bentuk Website</h2>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">Templat</span>
                <img
                  src={chosenTemplate.image}
                  alt={chosenTemplate.name}
                  className="mt-1 aspect-[16/10] w-full rounded-md border border-[#EFECE6] object-cover"
                />
                <p className="mt-1 truncate text-[11px] font-bold text-[#18181B]">
                  {chosenTemplate.name}
                </p>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">Tema Warna</span>
                <div className="mt-1 flex h-6 overflow-hidden rounded-md border border-[#E5E3DC]">
                  <span className="flex-1" style={{ backgroundColor: colorTheme.hex }} />
                  <span className="flex-1" style={{ backgroundColor: colorTheme.accentHex }} />
                  <span className="flex-1" style={{ backgroundColor: colorTheme.bgHex }} />
                  <span className="flex-1" style={{ backgroundColor: colorTheme.textHex }} />
                </div>
                <p className="mt-1 truncate text-[11px] font-bold text-[#18181B]">
                  {colorTheme.name}
                </p>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">Gaya Font</span>
                <p
                  className="mt-1 text-base leading-tight font-bold text-[#18181B]"
                  style={{ fontFamily: fontStyle.fontFamily }}
                >
                  Aa Bb
                </p>
                <p className="mt-0.5 truncate text-[11px] font-bold text-[#18181B]">
                  {fontStyle.fontNames}
                </p>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">Gaya Visual</span>
                <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#FAF9F6] px-2 py-1 text-[11px] font-bold text-[#18181B] ring-1 ring-[#DDD9D0]">
                  <Sparkles size={11} className="text-[#0B7A5C]" aria-hidden="true" />
                  {visualStyle.label}
                </span>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">Bentuk CTA</span>
                <span
                  className={cx(
                    "mt-1 inline-block px-2.5 py-1 text-[10px] font-bold text-white",
                    buttonShape.radiusClass,
                  )}
                  style={{ backgroundColor: colorTheme.hex }}
                >
                  {buttonShape.label}
                </span>
              </div>

              <div>
                <span className="block text-[10px] font-semibold text-[#71717A]">
                  Kedudukan Logo
                </span>
                <p className="mt-1.5 text-xs font-bold text-[#18181B]">{headerAlign.label}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#EFECE6] pt-2.5">
              <span className="mr-1 text-[10px] font-semibold text-[#71717A]">
                Seksyen Website Dipilih:
              </span>
              {activeSections.map((sec) => (
                <span
                  key={sec.id}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EDF7F2] px-2 py-0.5 text-[10px] font-semibold text-[#0B7A5C]"
                >
                  <Check size={10} strokeWidth={3} aria-hidden="true" />
                  {sec.label}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onJumpToStep(3)}
            className="inline-flex cursor-pointer items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-bold text-[#0B7A5C] transition hover:bg-[#EDF7F2]"
          >
            <Pencil size={12} aria-hidden="true" />
            Ubah
          </button>
        </div>
      </WizardCard>

      {/* 5. Status Pakej */}
      <WizardCard
        className={cx(
          "p-4 sm:px-5 sm:py-3.5",
          starterLimitReached && "border-amber-300 bg-amber-50/70",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#18181B]">
              <Crown size={15} className="text-amber-600" aria-hidden="true" />
              {planTitle}
            </span>
            <span className="text-[#DDD9D0]">|</span>
            {starterLimitReached ? (
              <span className="font-semibold text-amber-900">
                Kuota 1 laman percuma pelan Starter telah digunakan. Naik taraf ke Pelan Grow untuk
                menjana laman baharu.
              </span>
            ) : (
              <>
                <span className="text-[#52525B]">Website satu halaman (1 page)</span>
                <span className="text-[#DDD9D0]">|</span>
                <span className="text-[#52525B]">Menggunakan template sedia ada GOSME</span>
                <span className="text-[#DDD9D0]">|</span>
                <span className="font-semibold text-[#0B7A5C]">Sedia untuk penjanaan</span>
              </>
            )}
          </div>

          {starterLimitReached ? (
            <Link
              to="/studio/langganan"
              className="inline-flex items-center justify-center rounded-xl bg-[#0B7A5C] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#059669]"
            >
              Naik Taraf ke Pelan Grow
            </Link>
          ) : !apiConfigured && phase === "review" && onSimulateDemoFailure ? (
            <button
              type="button"
              onClick={onSimulateDemoFailure}
              className="cursor-pointer rounded-lg border border-[#DDD9D0] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#52525B] hover:bg-white"
            >
              Simulasi Ralat Demo
            </button>
          ) : null}
        </div>
      </WizardCard>
    </div>
  );
}
