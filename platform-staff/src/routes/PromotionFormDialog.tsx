// pragma: allowlist secret
import { Tag, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

export type PromotionRecord = {
  id: string;
  code: string;
  label: string;
  description: string | null;
  discount_type: "percent" | "fixed";
  discount_value: number;
  currency: string;
  plan_code: "starter" | "grow" | "pro" | null;
  max_redemptions: number | null;
  redemptions_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  show_on_frontpage: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

type PromotionFormDialogProps = {
  open: boolean;
  editing: PromotionRecord | null;
  onClose: () => void;
  onSaved: (promo: PromotionRecord, mode: "create" | "edit") => void;
};

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  return value.slice(0, 10);
}

export function PromotionFormDialog({
  open,
  editing,
  onClose,
  onSaved,
}: PromotionFormDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [code, setCode] = useState("");
  const [label, setLabel] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("20");
  const [planCode, setPlanCode] = useState("");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [showOnFrontpage, setShowOnFrontpage] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (!open) return;
    setError(null);
    setFieldErrors({});
    setSubmitting(false);
    if (editing) {
      setCode(editing.code);
      setLabel(editing.label);
      setDescription(editing.description ?? "");
      setDiscountType(editing.discount_type);
      setDiscountValue(String(editing.discount_value));
      setPlanCode(editing.plan_code ?? "");
      setMaxRedemptions(editing.max_redemptions !== null ? String(editing.max_redemptions) : "");
      setStartsAt(toDateInput(editing.starts_at));
      setEndsAt(toDateInput(editing.ends_at));
      setIsActive(editing.is_active);
      setShowOnFrontpage(editing.show_on_frontpage);
    } else {
      setCode("");
      setLabel("");
      setDescription("");
      setDiscountType("percent");
      setDiscountValue("20");
      setPlanCode("grow");
      setMaxRedemptions("");
      setStartsAt("");
      setEndsAt("");
      setIsActive(true);
      setShowOnFrontpage(false);
    }
  }, [open, editing]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      dialog.returnValue = "";
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const nextFieldErrors: Record<string, string[]> = {};
    const normalizedCode = code.trim().toUpperCase();
    if (!editing && !/^[A-Z0-9_-]{2,64}$/.test(normalizedCode)) {
      nextFieldErrors.code = [
        "Kod promosi mesti 2-64 aksara (huruf besar, nombor, '_' atau '-').",
      ];
    }
    if (label.trim().length < 2) {
      nextFieldErrors.label = ["Label kempen mesti sekurang-kurangnya 2 aksara."];
    }
    const numericDiscount = Number(discountValue);
    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      nextFieldErrors.discount_value = ["Nilai diskaun mesti lebih besar daripada 0."];
    } else if (discountType === "percent" && numericDiscount > 100) {
      nextFieldErrors.discount_value = ["Diskaun peratus tidak boleh melebihi 100%."];
    }
    if (maxRedemptions.trim() !== "") {
      const maxNum = Number(maxRedemptions);
      if (!Number.isInteger(maxNum) || maxNum < 1) {
        nextFieldErrors.max_redemptions = ["Had penebusan mesti nombor bulat sekurang-kurangnya 1."];
      }
    }
    if (startsAt && endsAt && endsAt < startsAt) {
      nextFieldErrors.ends_at = ["Tarikh tamat mesti sama atau selepas tarikh mula."];
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSubmitting(true);
    try {
      const basePayload = {
        label: label.trim(),
        description: description.trim() || null,
        discount_type: discountType,
        discount_value: numericDiscount,
        plan_code: planCode || null,
        max_redemptions: maxRedemptions.trim() ? Number(maxRedemptions) : null,
        starts_at: startsAt || null,
        ends_at: endsAt || null,
        is_active: isActive,
        show_on_frontpage: showOnFrontpage,
      };

      if (editing) {
        const res = await platformStaffApi.patch<{ data: PromotionRecord }>(
          `/promotions/${editing.id}`,
          basePayload,
        );
        onSaved(res.data, "edit");
      } else {
        const res = await platformStaffApi.post<{ data: PromotionRecord }>("/promotions", {
          ...basePayload,
          code: normalizedCode,
        });
        onSaved(res.data, "create");
      }
    } catch (err) {
      const apiErr = err as ApiError;
      if (apiErr.fields) setFieldErrors(apiErr.fields);
      setError(apiErr.message || "Gagal menyimpan kod promosi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
      }}
      className="m-auto w-[min(94vw,34rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
              aria-hidden="true"
            >
              <Tag size={19} />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold text-slate-50">
                {editing ? `Edit Promosi ${editing.code}` : "Tambah Kod Promosi"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                {editing
                  ? "Kemas kini butiran kempen, nilai diskaun, tempoh sah atau paparan frontpage."
                  : "Cipta kod diskaun baharu untuk digunakan oleh pelanggan semasa langganan."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Tutup dialog"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 disabled:opacity-40"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="promo-code" className="block text-xs font-medium text-slate-200">
                Kod Promosi <span className="text-rose-400">*</span>
              </label>
              <input
                id="promo-code"
                type="text"
                autoComplete="off"
                disabled={Boolean(editing)}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Contoh: GOSME25"
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 font-mono text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
              {fieldErrors.code?.[0] ? (
                <p className="mt-1 text-xs text-rose-300">{fieldErrors.code[0]}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="promo-plan" className="block text-xs font-medium text-slate-200">
                Pelan Layak
              </label>
              <select
                id="promo-plan"
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
              >
                <option value="">Semua Pelan</option>
                <option value="starter">Starter</option>
                <option value="grow">Grow</option>
                <option value="pro">Pro</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="promo-label" className="block text-xs font-medium text-slate-200">
              Label Kempen <span className="text-rose-400">*</span>
            </label>
            <input
              id="promo-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Contoh: Diskaun Pelancaran 25%"
              className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
            {fieldErrors.label?.[0] ? (
              <p className="mt-1 text-xs text-rose-300">{fieldErrors.label[0]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="promo-description" className="block text-xs font-medium text-slate-200">
              Penerangan (Pilihan)
            </label>
            <textarea
              id="promo-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nota ringkas atau syarat penggunaan kod promosi…"
              className="mt-1.5 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="promo-type" className="block text-xs font-medium text-slate-200">
                Jenis Diskaun
              </label>
              <select
                id="promo-type"
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "percent" | "fixed")}
                className="mt-1.5 h-10 w-full cursor-pointer rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
              >
                <option value="percent">Peratus (%)</option>
                <option value="fixed">Tetap (RM)</option>
              </select>
            </div>

            <div>
              <label htmlFor="promo-value" className="block text-xs font-medium text-slate-200">
                Nilai Diskaun <span className="text-rose-400">*</span>
              </label>
              <input
                id="promo-value"
                type="number"
                step="0.01"
                min="0.01"
                max={discountType === "percent" ? "100" : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
              />
              {fieldErrors.discount_value?.[0] ? (
                <p className="mt-1 text-xs text-rose-300">{fieldErrors.discount_value[0]}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="promo-max" className="block text-xs font-medium text-slate-200">
                Had Penebusan
              </label>
              <input
                id="promo-max"
                type="number"
                min="1"
                step="1"
                placeholder="Tiada had"
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
              />
              {fieldErrors.max_redemptions?.[0] ? (
                <p className="mt-1 text-xs text-rose-300">{fieldErrors.max_redemptions[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="promo-starts" className="block text-xs font-medium text-slate-200">
                Tarikh Mula
              </label>
              <input
                id="promo-starts"
                type="date"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="promo-ends" className="block text-xs font-medium text-slate-200">
                Tarikh Tamat
              </label>
              <input
                id="promo-ends"
                type="date"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3.5 text-sm text-slate-100 focus:border-emerald-400/70 focus:outline-none"
              />
              {fieldErrors.ends_at?.[0] ? (
                <p className="mt-1 text-xs text-rose-300">{fieldErrors.ends_at[0]}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl border border-slate-400/15 bg-[#0B1324]/70 p-3.5">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="size-4 accent-emerald-500"
              />
              <span>Aktifkan kod promosi ini serta-merta</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={showOnFrontpage}
                onChange={(e) => setShowOnFrontpage(e.target.checked)}
                className="size-4 accent-emerald-500"
              />
              <span>Papar pada bar pengumuman halaman utama gosme.my</span>
            </label>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-400/25 bg-[#0B1324] px-4 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800/80 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
          >
            {submitting
              ? "Menyimpan…"
              : editing
                ? "Simpan Perubahan"
                : "Cipta Kod Promosi"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
