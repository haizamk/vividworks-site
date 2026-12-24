import type { RefObject } from "react";
import { useState } from "react";
import { AlertTriangle, Award, Check, CheckCircle2, Globe, Loader2, Pencil, Trash2, X } from "lucide-react";
import { validateSlug } from "../../lib/slugHelper.ts";
import type { WizardDraftState } from "../../lib/wizardDraft.ts";
import { WizardCard, WizardField, WizardInput, WizardTextarea } from "./WizardFormControls.tsx";

const MAX_SELLING_POINTS = 5;

export type SubdomainCheckState = "idle" | "checking" | "available" | "taken" | "offline" | "error";

export function StepBusinessInfo({
  draft,
  subdomainCheckState,
  subdomainCheckMessage,
  subdomainInputRef,
  onBusinessNameChange,
  onSubdomainChange,
  onTaglineChange,
  onSummaryChange,
  onLocationChange,
  onSellingPointsChange,
}: {
  draft: WizardDraftState;
  subdomainCheckState: SubdomainCheckState;
  subdomainCheckMessage?: string | null;
  subdomainInputRef?: RefObject<HTMLInputElement | null>;
  onBusinessNameChange: (value: string) => void;
  onSubdomainChange: (value: string) => void;
  onTaglineChange: (value: string) => void;
  onSummaryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSellingPointsChange: (points: string[]) => void;
}) {
  const slugValidation = validateSlug(draft.slug);
  const displaySlug = draft.slug.trim() || "nama-perniagaan";
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [addingSlotIndex, setAddingSlotIndex] = useState<number | null>(null);
  const [addingValue, setAddingValue] = useState("");

  const points = draft.sellingPoints.slice(0, MAX_SELLING_POINTS);

  function startEdit(index: number) {
    setAddingSlotIndex(null);
    setAddingValue("");
    setEditingIndex(index);
    setEditingValue(points[index] ?? "");
  }

  function commitEdit(index: number) {
    const trimmed = editingValue.trim();
    if (!trimmed) return;
    const next = [...points];
    next[index] = trimmed;
    onSellingPointsChange(next);
    setEditingIndex(null);
    setEditingValue("");
  }

  function cancelEdit() {
    setEditingIndex(null);
    setEditingValue("");
  }

  function removePoint(index: number) {
    const next = points.filter((_, idx) => idx !== index);
    onSellingPointsChange(next);
    if (editingIndex === index) {
      cancelEdit();
    }
  }

  function startAdd(slotIndex: number) {
    if (points.length >= MAX_SELLING_POINTS) return;
    setEditingIndex(null);
    setEditingValue("");
    setAddingSlotIndex(slotIndex);
    setAddingValue("");
  }

  function commitAdd() {
    const trimmed = addingValue.trim();
    if (!trimmed || points.length >= MAX_SELLING_POINTS) return;
    onSellingPointsChange([...points, trimmed]);
    setAddingSlotIndex(null);
    setAddingValue("");
  }

  function cancelAdd() {
    setAddingSlotIndex(null);
    setAddingValue("");
  }

  return (
    <div className="space-y-5">
      {/* Top Hero Header matching mockup */}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <img
          src="/wizard/business-info-hero.svg"
          alt="Ilustrasi maklumat perniagaan"
          className="h-24 w-32 shrink-0 object-contain sm:h-28 sm:w-40"
        />
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#18181B] sm:text-[1.85rem]">
            Ceritakan tentang perniagaan kamu
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[#52525B]">
            Maklumat ini membantu AI menghasilkan kandungan website yang tepat dan menarik.
          </p>
        </div>
      </div>

      {/* Main White Form Card */}
      <WizardCard className="space-y-5">
        <WizardField id="wizard-business-name" label="Nama Perniagaan" required>
          <WizardInput
            id="wizard-business-name"
            required
            value={draft.businessName}
            onChange={(e) => onBusinessNameChange(e.target.value)}
            placeholder="Klinik Mesra Damai"
          />
        </WizardField>

        {/* Subdomain Percuma Laman Web (tepat selepas Nama Perniagaan) */}
        <WizardField id="wizard-subdomain" label="Subdomain Percuma Laman Web" required>
          <div className="space-y-2">
            <div className="flex min-h-11 w-full items-stretch overflow-hidden rounded-xl border border-[#DDD9D0] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors focus-within:border-[#0B7A5C] focus-within:ring-3 focus-within:ring-[#0B7A5C]/15">
              <span className="inline-flex shrink-0 items-center border-r border-[#EFECE6] bg-[#FAF9F6] px-3 font-mono text-xs font-medium text-[#52525B] select-none sm:text-sm">
                https://
              </span>
              <input
                ref={subdomainInputRef}
                id="wizard-subdomain"
                type="text"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={draft.slug}
                onChange={(e) => onSubdomainChange(e.target.value)}
                placeholder="klinik-mesra-damai"
                className="min-w-0 flex-1 bg-white px-3 py-2 font-mono text-sm font-semibold text-[#18181B] placeholder:font-normal placeholder:text-[#A1A1AA] focus:outline-none"
              />
              <span className="inline-flex shrink-0 items-center border-l border-[#EFECE6] bg-[#FAF9F6] px-3 font-mono text-xs font-semibold text-[#0B7A5C] select-none sm:text-sm">
                .gosme.my
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-[#52525B]">
                <Globe size={12} className="shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                <span className="truncate">https://{displaySlug}.gosme.my</span>
              </span>

              {!slugValidation.valid ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-700" role="alert">
                  <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{slugValidation.error}</span>
                </span>
              ) : subdomainCheckState === "checking" ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#52525B]" role="status">
                  <Loader2 size={13} className="shrink-0 animate-spin text-[#0B7A5C]" aria-hidden="true" />
                  <span>Sedang menyemak subdomain...</span>
                </span>
              ) : subdomainCheckState === "taken" ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-700" role="alert">
                  <AlertTriangle size={13} className="shrink-0" aria-hidden="true" />
                  <span>{subdomainCheckMessage || "Subdomain ini telah digunakan. Sila pilih nama lain."}</span>
                </span>
              ) : subdomainCheckState === "available" ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B7A5C]" role="status">
                  <CheckCircle2 size={13} className="shrink-0" aria-hidden="true" />
                  <span>Subdomain tersedia</span>
                </span>
              ) : subdomainCheckState === "offline" || subdomainCheckState === "error" ? (
                <span className="inline-flex items-center gap-1.5 text-[#71717A]" role="status">
                  <AlertTriangle size={12} className="shrink-0 text-amber-600" aria-hidden="true" />
                  <span>
                    {subdomainCheckMessage ||
                      "Format subdomain sah. Semakan ketersediaan sebenar memerlukan sambungan pelayan."}
                  </span>
                </span>
              ) : null}
            </div>
          </div>
        </WizardField>

        <WizardField id="wizard-tagline" label="Tagline / Moto Perniagaan">
          <WizardInput
            id="wizard-tagline"
            value={draft.tagline}
            onChange={(e) => onTaglineChange(e.target.value)}
            placeholder="Masakan tradisi Melayu asli sejak 2012"
          />
        </WizardField>

        <WizardField
          id="wizard-summary"
          label="Penerangan Ringkas Perniagaan"
          required
          rightMeta={`${draft.servicesSummary.length} / 300`}
        >
          <WizardTextarea
            id="wizard-summary"
            rows={3}
            maxLength={300}
            required
            value={draft.servicesSummary}
            onChange={(e) => onSummaryChange(e.target.value.slice(0, 300))}
            placeholder="Menyediakan sajian tradisi Melayu warisan asli, sarapan pagi, makan tengah hari serta tempahan katering kenduri untuk keluarga dan korporat."
          />
        </WizardField>

        <WizardField id="wizard-location" label="Lokasi / Kawasan Perniagaan">
          <WizardInput
            id="wizard-location"
            value={draft.location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="Bandar Baru Bangi, Selangor"
          />
        </WizardField>

        {/* Kelebihan Utama Perniagaan Section (Soft Green Box) */}
        <section
          aria-labelledby="wizard-selling-points-heading"
          className="rounded-xl border border-[#CFE5DA] bg-[#EDF7F2] p-4"
        >
          <div className="mb-3.5 flex items-start gap-2.5">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#D1FAE5] text-[#0B7A5C]">
              <Award size={16} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="wizard-selling-points-heading"
                className="text-sm font-bold text-[#18181B]"
              >
                Kelebihan Utama Perniagaan
              </h2>
              <p className="text-xs text-[#52525B]">
                Nyatakan sehingga 5 sebab pelanggan memilih perniagaan kamu.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {Array.from({ length: MAX_SELLING_POINTS }).map((_, idx) => {
              const itemText = points[idx];
              const isFilled = itemText !== undefined;
              const isEditing = editingIndex === idx;
              const isAddingHere = !isFilled && addingSlotIndex === idx;

              if (isFilled) {
                return (
                  <div
                    key={`point-${idx}`}
                    className="flex items-center justify-between gap-2.5 rounded-xl border border-[#DDD9D0] bg-white px-3 py-2 shadow-2xs"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#0B7A5C] text-[11px] font-bold text-white">
                        {idx + 1}
                      </span>
                      {isEditing ? (
                        <input
                          type="text"
                          aria-label={`Edit kelebihan ${idx + 1}`}
                          value={editingValue}
                          autoFocus
                          maxLength={120}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              commitEdit(idx);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              cancelEdit();
                            }
                          }}
                          className="w-full rounded-lg border border-[#0B7A5C] bg-[#FAF9F6] px-2.5 py-1 text-sm text-[#18181B] focus:outline-none"
                        />
                      ) : (
                        <span className="truncate text-sm text-[#18181B]">{itemText}</span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() => commitEdit(idx)}
                            aria-label={`Simpan kelebihan ${idx + 1}`}
                            className="grid size-7 cursor-pointer place-items-center rounded-lg bg-[#0B7A5C] text-white transition hover:bg-[#059669]"
                          >
                            <Check size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={cancelEdit}
                            aria-label="Batal edit"
                            className="grid size-7 cursor-pointer place-items-center rounded-lg border border-[#DDD9D0] bg-white text-[#52525B] transition hover:bg-[#FAF9F6]"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => startEdit(idx)}
                            aria-label={`Edit kelebihan ${idx + 1}`}
                            className="grid size-7 cursor-pointer place-items-center rounded-lg text-[#71717A] transition hover:bg-[#F5F4F0] hover:text-[#18181B]"
                          >
                            <Pencil size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removePoint(idx)}
                            aria-label={`Padam kelebihan ${idx + 1}`}
                            className="grid size-7 cursor-pointer place-items-center rounded-lg text-[#71717A] transition hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`empty-slot-${idx}`}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-dashed border-[#C7C2B8] bg-white/55 px-3 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="grid size-5 shrink-0 place-items-center rounded-full bg-[#A1A1AA] text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    {isAddingHere ? (
                      <input
                        type="text"
                        aria-label={`Tambah kelebihan ${idx + 1}`}
                        value={addingValue}
                        autoFocus
                        maxLength={120}
                        placeholder="Contoh: Jaminan kepuasan pelanggan"
                        onChange={(e) => setAddingValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitAdd();
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            cancelAdd();
                          }
                        }}
                        className="w-full rounded-lg border border-[#0B7A5C] bg-white px-2.5 py-1 text-sm text-[#18181B] focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => startAdd(idx)}
                        className="w-full cursor-pointer text-left text-sm text-[#71717A] transition hover:text-[#18181B]"
                      >
                        Tambah kelebihan
                      </button>
                    )}
                  </div>

                  {isAddingHere ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={commitAdd}
                        aria-label={`Simpan kelebihan baharu ${idx + 1}`}
                        className="grid size-7 cursor-pointer place-items-center rounded-lg bg-[#0B7A5C] text-white transition hover:bg-[#059669]"
                      >
                        <Check size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={cancelAdd}
                        aria-label="Batal tambah"
                        className="grid size-7 cursor-pointer place-items-center rounded-lg border border-[#DDD9D0] bg-white text-[#52525B] transition hover:bg-[#FAF9F6]"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </WizardCard>
    </div>
  );
}
