// pragma: allowlist secret
import { AlertTriangle, ArrowDownCircle, ArrowUpCircle, CheckCircle2, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useToast } from "@/components/ui";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

export type PlanCode = "free" | "grow" | "pro" | "elite";

export type PlanOption = {
  code: PlanCode;
  label: string;
  badge: string;
  rank: number;
  description: string;
};

export const MANUAL_PLAN_OPTIONS: PlanOption[] = [
  {
    code: "free",
    label: "Starter (Percuma)",
    badge: "Starter",
    rank: 0,
    description: "1 laman web asas, tanpa kuota pangkalan data GDH atau modul GOSME Suite.",
  },
  {
    code: "grow",
    label: "Grow",
    badge: "Grow",
    rank: 1,
    description: "Sehingga 10 laman web, kuota AI bulanan & 5 pangkalan data GDH.",
  },
  {
    code: "pro",
    label: "Pro (GOSME Suite)",
    badge: "Pro",
    rank: 2,
    description:
      "Semua modul perniagaan (Kedai Moden, Sajian Moden, StayLoka, ServisLoka, AutoPro), 30 laman web & 10 pangkalan data GDH.",
  },
  {
    code: "elite",
    label: "Elite (Kustom)",
    badge: "Elite",
    rank: 3,
    description: "Kuota korporat / kustom, 25 pangkalan data GDH & had hosting tanpa had.",
  },
];

export function normalizeManualPlanCode(raw: string | null | undefined): PlanCode | null {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return null;
  if (value === "starter" || value === "free") return "free";
  if (value === "grow") return "grow";
  if (value === "pro" || value === "professional") return "pro";
  if (value === "elite" || value === "business") return "elite";
  return null;
}

export function formatPlanBadgeLabel(raw: string | null | undefined): string {
  const norm = normalizeManualPlanCode(raw);
  if (norm === "free") return "Starter";
  if (norm === "grow") return "Grow";
  if (norm === "pro") return "Pro";
  if (norm === "elite") return "Elite";
  return "Tiada Pelan";
}

export function planBadgeClassName(raw: string | null | undefined): string {
  const norm = normalizeManualPlanCode(raw);
  if (norm === "elite") return "border-amber-400/35 bg-amber-500/15 text-amber-200";
  if (norm === "pro") return "border-emerald-400/35 bg-emerald-500/15 text-emerald-200";
  if (norm === "grow") return "border-cyan-400/35 bg-cyan-500/15 text-cyan-200";
  if (norm === "free") return "border-slate-400/25 bg-slate-500/15 text-slate-200";
  return "border-slate-500/25 bg-slate-800/60 text-slate-400";
}

export type ChangePlanResult = {
  id: string;
  tenant_id: string;
  plan_code: string;
  previous_plan_code: string | null;
  direction: "upgrade" | "downgrade" | "change" | "end";
  status: string;
  payment_provider: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

export type ChangePlanDialogProps = {
  open: boolean;
  tenantId: string;
  businessName: string;
  businessSlug?: string | null;
  customerEmail?: string | null;
  currentPlanCode?: string | null;
  currentProvider?: string | null;
  onClose: () => void;
  onSuccess: (updated: ChangePlanResult) => void;
};

function toDateInputAfterDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ChangePlanDialog({
  open,
  tenantId,
  businessName,
  businessSlug,
  customerEmail,
  currentPlanCode,
  currentProvider,
  onClose,
  onSuccess,
}: ChangePlanDialogProps) {
  const { pushToast } = useToast();
  const titleId = useId();
  const reasonId = useId();
  const endsAtId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  const normalizedCurrent = useMemo(() => normalizeManualPlanCode(currentPlanCode), [currentPlanCode]);
  const currentOption = useMemo(
    () => MANUAL_PLAN_OPTIONS.find((p) => p.code === normalizedCurrent) ?? null,
    [normalizedCurrent],
  );

  const [selectedPlan, setSelectedPlan] = useState<PlanCode>("grow");
  const [endsAtDate, setEndsAtDate] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const nextDefault: PlanCode = normalizedCurrent === "free" || normalizedCurrent === null ? "grow" : normalizedCurrent === "grow" ? "pro" : normalizedCurrent;
      setSelectedPlan(nextDefault);
      setEndsAtDate("");
      setReason("");
      setError(null);
    }
  }, [open, normalizedCurrent]);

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

  const selectedOption = useMemo(
    () => MANUAL_PLAN_OPTIONS.find((p) => p.code === selectedPlan) ?? MANUAL_PLAN_OPTIONS[0],
    [selectedPlan],
  );

  const direction = useMemo<"upgrade" | "downgrade" | "same">(() => {
    if (!currentOption) return "upgrade";
    if (selectedOption.rank > currentOption.rank) return "upgrade";
    if (selectedOption.rank < currentOption.rank) return "downgrade";
    return "same";
  }, [currentOption, selectedOption]);

  const isSameWithoutExpiry = direction === "same" && !endsAtDate.trim();
  const isPayPalProvider = Boolean(currentProvider && currentProvider.toLowerCase().includes("paypal"));
  const canSubmit = !submitting && !isSameWithoutExpiry && reason.trim().length >= 3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        operation: "change_plan",
        plan_code: selectedPlan,
        reason: reason.trim(),
      };
      if (endsAtDate.trim()) {
        payload.ends_at = `${endsAtDate.trim()}T23:59:59+08:00`;
      }

      const res = await platformStaffApi.post<{ data: ChangePlanResult }>(
        `/tenants/${tenantId}/subscriptions/adjust`,
        payload,
      );

      const result = res.data;
      const actionText =
        result.direction === "upgrade"
          ? "dinaik taraf"
          : result.direction === "downgrade"
            ? "diturun taraf"
            : "dikemas kini";

      pushToast({
        tone: "success",
        title: `Pelan berjaya ${actionText}`,
        description: `${businessName} kini berada pada pelan ${formatPlanBadgeLabel(result.plan_code)}.`,
      });
      onSuccess(result);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || "Gagal mengemas kini pelan langganan.");
      pushToast({
        tone: "error",
        title: "Gagal menukar pelan",
        description: apiErr.message || "Sila semak input dan cuba semula.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !submitting) onClose();
      }}
      className="m-auto w-[min(94vw,40rem)] rounded-2xl border border-slate-400/20 bg-[#101B2E] p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-[2px]"
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="flex max-h-[90vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-400/15 px-6 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-bold text-slate-50">
              Naik / Turun Taraf Pelan Secara Manual
            </h2>
            <p className="mt-1 truncate text-xs text-slate-400">
              Akaun Perniagaan: <strong className="text-slate-200">{businessName}</strong>
              {businessSlug ? ` (${businessSlug})` : ""}
              {customerEmail ? ` · ${customerEmail}` : ""}
            </p>
          </div>
          <button
            type="button"
            aria-label="Tutup dialog tukar pelan"
            onClick={onClose}
            disabled={submitting}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg border border-slate-400/20 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Current plan + direction indicator */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400">Pelan Semasa:</span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${planBadgeClassName(currentPlanCode)}`}
              >
                {formatPlanBadgeLabel(currentPlanCode)}
              </span>
            </div>

            {direction === "upgrade" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-200">
                <ArrowUpCircle size={13} aria-hidden="true" />
                Naik Taraf (Upgrade)
              </span>
            ) : direction === "downgrade" ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-0.5 font-semibold text-amber-200">
                <ArrowDownCircle size={13} aria-hidden="true" />
                Turun Taraf (Downgrade)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/30 bg-slate-500/15 px-2.5 py-0.5 font-semibold text-slate-300">
                <CheckCircle2 size={13} aria-hidden="true" />
                Pelan Semasa
              </span>
            )}
          </div>

          {/* Plan selection cards */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-300">Pilih Pelan Sasaran</legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {MANUAL_PLAN_OPTIONS.map((option) => {
                const isSelected = selectedPlan === option.code;
                const isCurrent = normalizedCurrent === option.code;
                return (
                  <label
                    key={option.code}
                    className={`flex cursor-pointer flex-col gap-1 rounded-xl border p-3.5 transition-colors ${
                      isSelected
                        ? "border-emerald-400/70 bg-emerald-500/10"
                        : "border-slate-400/15 bg-[#0B1324] hover:border-slate-400/35"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                        <input
                          type="radio"
                          name="plan_code"
                          value={option.code}
                          checked={isSelected}
                          onChange={() => setSelectedPlan(option.code)}
                          className="accent-emerald-500"
                        />
                        {option.label}
                      </span>
                      {isCurrent ? (
                        <span className="rounded-full border border-slate-400/25 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          Semasa
                        </span>
                      ) : null}
                    </div>
                    <p className="pl-5 text-[11px] leading-relaxed text-slate-400">
                      {option.description}
                    </p>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Optional expiry date */}
          <div className="space-y-2">
            <label htmlFor={endsAtId} className="block text-xs font-semibold text-slate-300">
              Tarikh Tamat Langganan (Pilihan)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={endsAtId}
                type="date"
                value={endsAtDate}
                min={toDateInputAfterDays(1)}
                onChange={(e) => setEndsAtDate(e.target.value)}
                className="h-10 min-w-0 flex-1 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setEndsAtDate("")}
                className="h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Tiada tamat
              </button>
              <button
                type="button"
                onClick={() => setEndsAtDate(toDateInputAfterDays(30))}
                className="h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                +30 hari
              </button>
              <button
                type="button"
                onClick={() => setEndsAtDate(toDateInputAfterDays(365))}
                className="h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                +1 tahun
              </button>
            </div>
          </div>

          {/* Required audit reason */}
          <div className="space-y-1.5">
            <label htmlFor={reasonId} className="block text-xs font-semibold text-slate-300">
              Sebab Perubahan (Wajib untuk Log Audit)
            </label>
            <textarea
              id={reasonId}
              required
              minLength={3}
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Bayaran pindahan bank disahkan / Tempoh percubaan khas pelanggan"
              className="w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </div>

          {/* Warnings */}
          <div className="space-y-1.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-100">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>Nota Penting Operasi</span>
            </div>
            {direction === "downgrade" ? (
              <p className="leading-relaxed">
                &bull; Turun taraf pelan tidak memadam laman web atau pangkalan data sedia ada, tetapi
                mengehadkan kuota dan akses modul baharu mengikut pelan sasaran.
              </p>
            ) : null}
            <p className="leading-relaxed">
              &bull; Perubahan manual ini mengemas kini kelayakan tempatan GOSME serta-merta dan{" "}
              <strong>tidak membatalkan atau mengubah bil berulang di PayPal secara automatik</strong>.
              {isPayPalProvider ? " (Akaun ini sedang menggunakan langganan PayPal.)" : ""}
            </p>
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-400/15 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              direction === "downgrade"
                ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
            }`}
          >
            {submitting
              ? "Menyimpan…"
              : direction === "upgrade"
                ? `Sahkan Naik Taraf ke ${selectedOption.badge}`
                : direction === "downgrade"
                  ? `Sahkan Turun Taraf ke ${selectedOption.badge}`
                  : "Kemas Kini Langganan"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
