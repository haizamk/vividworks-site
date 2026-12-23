import { useMemo, useState } from "react";
import {
  Check,
  Eye,
  Layers,
  LayoutTemplate,
  MousePointerClick,
  Palette,
  SlidersHorizontal,
  Sparkles,
  Type,
  X,
} from "lucide-react";
import { templates, type TemplateItem } from "../../data/templates.ts";
import { cx } from "../../lib/cx.ts";
import {
  WIZARD_BUTTON_SHAPES,
  WIZARD_COLOR_THEMES,
  WIZARD_FONT_STYLES,
  WIZARD_HEADER_ALIGNMENTS,
  WIZARD_SECTION_OPTIONS,
  WIZARD_VISUAL_STYLES,
  recommendTemplatesForActivity,
  type WizardDraftState,
  type WizardVisualStyleId,
} from "../../lib/wizardDraft.ts";
import { WizardCard } from "./WizardFormControls.tsx";

function VisualStyleMiniWireframe({ styleId }: { styleId: WizardVisualStyleId }) {
  if (styleId === "minimal") {
    return (
      <div className="flex h-11 flex-col justify-center gap-1 rounded-lg border border-[#E5E3DC] bg-white p-2">
        <div className="mx-auto h-1.5 w-10 rounded-full bg-[#18181B]" />
        <div className="mx-auto h-1 w-14 rounded-full bg-[#D4D0C7]" />
        <div className="mx-auto mt-0.5 h-2 w-6 rounded-full bg-[#0B7A5C]/80" />
      </div>
    );
  }
  if (styleId === "professional") {
    return (
      <div className="grid h-11 grid-cols-[1.2fr_1fr] gap-1.5 rounded-lg border border-[#E5E3DC] bg-[#F8FAFC] p-1.5">
        <div className="flex flex-col justify-center gap-1">
          <div className="h-1.5 w-full rounded bg-[#0F172A]" />
          <div className="h-1 w-3/4 rounded bg-[#94A3B8]" />
          <div className="h-2 w-7 rounded bg-[#0B7A5C]" />
        </div>
        <div className="rounded bg-[#CBD5E1]" />
      </div>
    );
  }
  if (styleId === "creative") {
    return (
      <div className="grid h-11 grid-cols-2 gap-1 rounded-lg border border-[#E5E3DC] bg-gradient-to-br from-[#ECFDF5] to-[#FEF3C7] p-1.5">
        <div className="rounded-md bg-[#0B7A5C]/85 p-1">
          <div className="h-1 w-5 rounded bg-white/90" />
        </div>
        <div className="flex flex-col gap-1">
          <div className="h-3.5 rounded-md bg-white shadow-2xs" />
          <div className="h-3.5 rounded-md bg-white shadow-2xs" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-11 flex-col justify-between rounded-lg border border-[#D6D0C4] bg-[#1C1917] p-2 text-white">
      <div className="h-1 w-6 rounded-full bg-[#D97706]" />
      <div className="h-1.5 w-12 rounded-full bg-white/90" />
      <div className="flex gap-1">
        <div className="h-1.5 w-4 rounded bg-white/30" />
        <div className="h-1.5 w-4 rounded bg-white/30" />
      </div>
    </div>
  );
}

export function StepDesignSelection({
  draft,
  onUpdateDraft,
}: {
  draft: WizardDraftState;
  onUpdateDraft: (patch: Partial<WizardDraftState>) => void;
}) {
  const [previewModalTemplate, setPreviewModalTemplate] = useState<TemplateItem | null>(null);

  const recommendedTemplates = useMemo(
    () => recommendTemplatesForActivity(draft.businessCategory, draft.customCategory, templates, 5),
    [draft.businessCategory, draft.customCategory],
  );

  const activeCategoryLabel =
    draft.businessCategory === "Lain-lain" && draft.customCategory.trim()
      ? draft.customCategory.trim()
      : draft.businessCategory || "Perniagaan Anda";

  const activeColorTheme =
    WIZARD_COLOR_THEMES.find((t) => t.id === draft.colorTheme) ?? WIZARD_COLOR_THEMES[0]!;

  return (
    <div className="space-y-4">
      {/* Top Hero Header */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <img
          src="/wizard/design-hero.svg"
          alt="Ilustrasi pemilihan reka bentuk website"
          className="h-24 w-32 shrink-0 object-contain sm:h-28 sm:w-40"
        />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] sm:text-[1.85rem]">
            Pilih Reka Bentuk Website
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#52525B]">
            Pilih templat, warna, tipografi dan gaya visual untuk website perniagaan.
          </p>
        </div>
      </div>

      {/* Card 1: Templat disyorkan (5 templat daripada katalog aktif) */}
      <WizardCard className="p-4 sm:p-5">
        <div className="mb-3.5 flex items-start gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
            <Layers size={15} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[#18181B]">
              Templat disyorkan untuk{" "}
              <span className="text-[#0B7A5C]">{activeCategoryLabel}</span>
            </h2>
            <p className="text-xs text-[#52525B]">
              Pilih templat yang sesuai dengan aktiviti perniagaan.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recommendedTemplates.map((tpl, idx) => {
            const isSelected = draft.templateId === tpl.id;
            const isPrimaryRecommended = idx === 0;

            return (
              <div
                key={tpl.id}
                role="radio"
                aria-checked={isSelected}
                tabIndex={0}
                onClick={() => onUpdateDraft({ templateId: tpl.id })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onUpdateDraft({ templateId: tpl.id });
                  }
                }}
                className={cx(
                  "group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition",
                  isSelected
                    ? "border-[#0B7A5C] bg-[#EDF7F2]/35 ring-1 ring-[#0B7A5C]"
                    : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/55",
                )}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#EFECE6] bg-[#FAF9F6]">
                  <img
                    src={tpl.image}
                    alt={tpl.alt}
                    className="size-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
                  />
                  {isPrimaryRecommended ? (
                    <span className="absolute top-2 left-2 rounded-full bg-[#0B7A5C] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      Disyorkan
                    </span>
                  ) : null}
                  {isSelected ? (
                    <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-[#0B7A5C] text-white shadow-xs">
                      <Check size={12} strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewModalTemplate(tpl);
                    }}
                    aria-label={`Lihat pratonton besar ${tpl.name}`}
                    className="absolute right-2 bottom-2 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#DDD9D0] bg-white/95 px-2 py-1 text-[10px] font-semibold text-[#18181B] shadow-xs transition hover:bg-white"
                  >
                    <Eye size={11} aria-hidden="true" />
                    Lihat
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#18181B]">{tpl.name}</h3>
                      {isSelected ? (
                        <span className="rounded-full bg-[#E8F5EF] px-2 py-0.5 text-[10px] font-bold text-[#0B7A5C]">
                          Dipilih
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#52525B]">
                      {tpl.description}
                    </p>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 pt-1">
                    <span className="rounded-md bg-[#F5F4F0] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B]">
                      {tpl.category}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </WizardCard>

      {/* Card 2: Gaya Visual Website */}
      <WizardCard className="space-y-5 p-4 sm:p-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#E8F5EF] text-[#0B7A5C]">
            <SlidersHorizontal size={15} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-bold text-[#18181B]">Gaya Visual Website</h2>
        </div>

        {/* 1. Tema Warna (5 tema, 4 warna setiap kad) */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-[#EFECE6] pt-4 md:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="flex items-start gap-2">
            <Palette size={14} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
            <div>
              <h3 className="text-xs font-bold text-[#18181B]">Tema Warna</h3>
              <p className="text-[11px] text-[#71717A]">Pilih palet warna utama.</p>
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {WIZARD_COLOR_THEMES.map((theme) => {
              const selected = draft.colorTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateDraft({ colorTheme: theme.id })}
                  className={cx(
                    "relative cursor-pointer rounded-xl border p-2 text-left transition",
                    selected
                      ? "border-[#0B7A5C] bg-[#EDF7F2]/50 ring-1 ring-[#0B7A5C]"
                      : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
                  )}
                >
                  {selected ? (
                    <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-[#0B7A5C] text-white">
                      <Check size={10} strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                  {/* 4-color palette swatches + mini component bar */}
                  <div className="mb-1.5 flex h-5 overflow-hidden rounded-md border border-[#E5E3DC]">
                    <span className="flex-1" style={{ backgroundColor: theme.hex }} title="Warna Utama" />
                    <span className="flex-1" style={{ backgroundColor: theme.accentHex }} title="Warna Sekunder" />
                    <span className="flex-1" style={{ backgroundColor: theme.bgHex }} title="Warna Latar" />
                    <span className="flex-1" style={{ backgroundColor: theme.textHex }} title="Warna Teks" />
                  </div>
                  <p className="truncate text-[11px] font-bold text-[#18181B]">{theme.name}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Gaya Font & Tipografi */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-[#EFECE6] pt-4 md:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="flex items-start gap-2">
            <Type size={14} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
            <div>
              <h3 className="text-xs font-bold text-[#18181B]">Gaya Font</h3>
              <p className="text-[11px] text-[#71717A]">Pilih gaya tipografi.</p>
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-2">
            {WIZARD_FONT_STYLES.map((font) => {
              const selected = draft.fontStyle === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateDraft({ fontStyle: font.id })}
                  className={cx(
                    "relative cursor-pointer rounded-xl border px-3 py-2.5 text-left transition",
                    selected
                      ? "border-[#0B7A5C] bg-[#EDF7F2]/50 ring-1 ring-[#0B7A5C]"
                      : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
                  )}
                >
                  {selected ? (
                    <span className="absolute top-2 right-2 grid size-4 place-items-center rounded-full bg-[#0B7A5C] text-white">
                      <Check size={10} strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                  <div className="flex items-center justify-between gap-2 pr-5">
                    <span className="text-xs font-bold text-[#18181B]">
                      {font.name} — {font.fontNames}
                    </span>
                  </div>
                  <p
                    className="mt-1 truncate text-sm font-semibold text-[#18181B]"
                    style={{ fontFamily: font.fontFamily }}
                  >
                    {font.sampleText}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#71717A]">{font.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Gaya Visual & Bentuk Butang CTA */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-[#EFECE6] pt-4 lg:grid-cols-2">
          {/* Gaya Visual */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#0B7A5C]" aria-hidden="true" />
              <h3 className="text-xs font-bold text-[#18181B]">Gaya Visual</h3>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WIZARD_VISUAL_STYLES.map((style) => {
                const selected = draft.visualStyle === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateDraft({ visualStyle: style.id })}
                    className={cx(
                      "relative cursor-pointer rounded-xl border p-2 text-center transition",
                      selected
                        ? "border-[#0B7A5C] bg-[#EDF7F2]/50 ring-1 ring-[#0B7A5C]"
                        : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
                    )}
                  >
                    {selected ? (
                      <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-[#0B7A5C] text-white">
                        <Check size={10} strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : null}
                    <VisualStyleMiniWireframe styleId={style.id} />
                    <span className="mt-1.5 block text-[11px] font-bold text-[#18181B]">
                      {style.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bentuk Butang CTA */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <MousePointerClick size={14} className="text-[#0B7A5C]" aria-hidden="true" />
              <h3 className="text-xs font-bold text-[#18181B]">Bentuk Butang CTA</h3>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {WIZARD_BUTTON_SHAPES.map((shape) => {
                const selected = draft.buttonShape === shape.id;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onUpdateDraft({ buttonShape: shape.id })}
                    className={cx(
                      "relative flex cursor-pointer flex-col items-center justify-between rounded-xl border p-2.5 text-center transition",
                      selected
                        ? "border-[#0B7A5C] bg-[#EDF7F2]/50 ring-1 ring-[#0B7A5C]"
                        : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
                    )}
                  >
                    {selected ? (
                      <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-[#0B7A5C] text-white">
                        <Check size={10} strokeWidth={3} aria-hidden="true" />
                      </span>
                    ) : null}
                    <span
                      className={cx(
                        "inline-block px-2.5 py-1 text-[10px] font-bold text-white",
                        shape.radiusClass,
                      )}
                      style={{ backgroundColor: activeColorTheme.hex }}
                    >
                      Tempah
                    </span>
                    <span className="mt-2 block text-[11px] font-bold text-[#18181B]">
                      {shape.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Kedudukan Logo Header */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-[#EFECE6] pt-4 md:grid-cols-[10rem_minmax(0,1fr)]">
          <div className="flex items-start gap-2">
            <LayoutTemplate size={14} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
            <div>
              <h3 className="text-xs font-bold text-[#18181B]">Kedudukan Logo Header</h3>
              <p className="text-[11px] text-[#71717A]">Susunan bar atas website.</p>
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-3 gap-2.5">
            {WIZARD_HEADER_ALIGNMENTS.map((align) => {
              const selected = draft.headerAlignment === align.id;
              return (
                <button
                  key={align.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateDraft({ headerAlignment: align.id })}
                  className={cx(
                    "relative cursor-pointer rounded-xl border p-2.5 text-center transition",
                    selected
                      ? "border-[#0B7A5C] bg-[#EDF7F2]/50 ring-1 ring-[#0B7A5C]"
                      : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/50",
                  )}
                >
                  {selected ? (
                    <span className="absolute -top-1.5 -right-1.5 grid size-4 place-items-center rounded-full bg-[#0B7A5C] text-white">
                      <Check size={10} strokeWidth={3} aria-hidden="true" />
                    </span>
                  ) : null}
                  {/* Mini header bar wireframe */}
                  <div className="mb-1.5 flex h-6 items-center rounded border border-[#E5E3DC] bg-[#FAF9F6] px-2">
                    {align.id === "left" ? (
                      <div className="flex w-full items-center justify-between">
                        <span className="h-2.5 w-6 rounded-sm bg-[#0B7A5C]" />
                        <div className="flex gap-1">
                          <span className="h-1 w-3 rounded bg-[#CBD5E1]" />
                          <span className="h-1 w-3 rounded bg-[#CBD5E1]" />
                        </div>
                      </div>
                    ) : align.id === "center" ? (
                      <div className="flex w-full items-center justify-center">
                        <span className="h-2.5 w-7 rounded-sm bg-[#0B7A5C]" />
                      </div>
                    ) : (
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="h-2 w-4 rounded-sm bg-[#0B7A5C]" />
                        <span className="h-1 w-8 rounded bg-[#CBD5E1]" />
                        <span className="h-2 w-4 rounded-full bg-[#059669]" />
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] font-bold text-[#18181B]">{align.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5. Bahagian Website Pilihan (8 checkboxes) */}
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 border-t border-[#EFECE6] pt-4 md:grid-cols-[10rem_minmax(0,1fr)]">
          <div>
            <h3 className="text-xs font-bold text-[#18181B]">Bahagian Website Pilihan</h3>
            <p className="text-[11px] text-[#71717A]">Tandakan bahagian untuk dipaparkan.</p>
          </div>
          <div className="grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {WIZARD_SECTION_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className={cx(
                  "flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition",
                  draft.sections[opt.id]
                    ? "border-[#0B7A5C]/40 bg-[#EDF7F2]/40 text-[#18181B]"
                    : "border-[#DDD9D0] bg-white text-[#52525B]",
                )}
              >
                <input
                  type="checkbox"
                  checked={Boolean(draft.sections[opt.id])}
                  onChange={(e) =>
                    onUpdateDraft({
                      sections: { ...draft.sections, [opt.id]: e.target.checked },
                    })
                  }
                  className="size-3.5 shrink-0 accent-[#0B7A5C]"
                />
                <span className="truncate">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>
      </WizardCard>

      {/* Template Enlarged Preview Modal */}
      {previewModalTemplate ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Pratonton besar ${previewModalTemplate.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreviewModalTemplate(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#DDD9D0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EFECE6] px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#18181B]">{previewModalTemplate.name}</h3>
                <p className="text-xs text-[#52525B]">{previewModalTemplate.category}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalTemplate(null)}
                aria-label="Tutup pratonton"
                className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#DDD9D0] text-[#52525B] hover:bg-[#FAF9F6]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3 p-5">
              <img
                src={previewModalTemplate.image}
                alt={previewModalTemplate.alt}
                className="w-full rounded-xl border border-[#EFECE6] object-cover"
              />
              <p className="text-xs leading-relaxed text-[#52525B]">
                {previewModalTemplate.description}
              </p>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPreviewModalTemplate(null)}
                  className="cursor-pointer rounded-xl border border-[#DDD9D0] bg-white px-4 py-2 text-xs font-semibold text-[#18181B] hover:bg-[#FAF9F6]"
                >
                  Tutup
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateDraft({ templateId: previewModalTemplate.id });
                    setPreviewModalTemplate(null);
                  }}
                  className="cursor-pointer rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-bold text-white hover:bg-[#059669]"
                >
                  Pilih Templat Ini
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
