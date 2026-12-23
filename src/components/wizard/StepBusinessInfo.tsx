import { useState } from "react";
import { Award, Check, Pencil, Trash2, X } from "lucide-react";
import type { WizardDraftState } from "../../lib/wizardDraft.ts";
import { WizardCard, WizardField, WizardInput, WizardTextarea } from "./WizardFormControls.tsx";

const MAX_SELLING_POINTS = 5;

export function StepBusinessInfo({
  draft,
  onTaglineChange,
  onSummaryChange,
  onLocationChange,
  onSellingPointsChange,
}: {
  draft: WizardDraftState;
  onTaglineChange: (value: string) => void;
  onSummaryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSellingPointsChange: (points: string[]) => void;
}) {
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
