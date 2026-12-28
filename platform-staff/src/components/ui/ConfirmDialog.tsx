// pragma: allowlist secret
import { AlertTriangle, Info, ShieldAlert, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

export type ConfirmDialogTone = "danger" | "warning" | "primary";

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  consequences?: string[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmDialogTone;
  /** When set, the user must type this exact text before confirming (e.g. email for permanent delete). */
  requireConfirmText?: string;
  requireConfirmLabel?: string;
  /** When true, the user must provide a reason (min 3 characters) passed to onConfirm(reason). */
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  loading?: boolean;
  onConfirm: (reason?: string) => void;
  onCancel: () => void;
};

const TONE_META: Record<
  ConfirmDialogTone,
  { iconWrap: string; confirmBtn: string; icon: "danger" | "warning" | "primary" }
> = {
  danger: {
    iconWrap: "border-rose-500/30 bg-rose-500/15 text-rose-300",
    confirmBtn: "bg-rose-600 text-white hover:bg-rose-500 focus-visible:outline-rose-400",
    icon: "danger",
  },
  warning: {
    iconWrap: "border-amber-500/30 bg-amber-500/15 text-amber-300",
    confirmBtn: "bg-amber-500 text-slate-950 hover:bg-amber-400 focus-visible:outline-amber-300",
    icon: "warning",
  },
  primary: {
    iconWrap: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    confirmBtn: "bg-emerald-500 text-slate-950 hover:bg-emerald-400 focus-visible:outline-emerald-300",
    icon: "primary",
  },
};

export function ConfirmDialog({
  open,
  title,
  description,
  consequences,
  confirmLabel = "Sahkan",
  cancelLabel = "Batal",
  tone = "primary",
  requireConfirmText,
  requireConfirmLabel,
  requireReason = false,
  reasonLabel = "Sebab pemadaman (wajib direkodkan dalam log audit):",
  reasonPlaceholder = "Contoh: Pembersihan data ujian oleh Super Admin",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const inputId = useId();
  const reasonId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [typedText, setTypedText] = useState("");
  const [reasonText, setReasonText] = useState("");

  useEffect(() => {
    if (!open) {
      setTypedText("");
      setReasonText("");
    }
  }, [open]);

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

  const meta = TONE_META[tone];
  const requiresMatch = Boolean(requireConfirmText);
  const matches = !requiresMatch || typedText.trim() === requireConfirmText;
  const trimmedReason = reasonText.trim();
  const reasonValid = !requireReason || trimmedReason.length >= 3;
  const confirmDisabled = loading || !matches || !reasonValid;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!loading) onCancel();
      }}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl border ${meta.iconWrap}`}
              aria-hidden="true"
            >
              {meta.icon === "danger" ? (
                <ShieldAlert size={20} />
              ) : meta.icon === "warning" ? (
                <AlertTriangle size={20} />
              ) : (
                <Info size={20} />
              )}
            </span>
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-semibold text-slate-50">
                {title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Tutup dialog"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100 disabled:opacity-40"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {consequences && consequences.length > 0 ? (
          <ul className="mt-4 space-y-1.5 rounded-xl border border-slate-400/15 bg-[#0B1324] px-4 py-3 text-xs text-slate-300">
            {consequences.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {requiresMatch ? (
          <div className="mt-4">
            <label htmlFor={inputId} className="block text-xs font-medium text-slate-300">
              {requireConfirmLabel ?? (
                <>
                  Taip <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-rose-300">{requireConfirmText}</code> untuk mengesahkan:
                </>
              )}
            </label>
            <input
              id={inputId}
              type="text"
              autoComplete="off"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={requireConfirmText}
              className="mt-2 min-h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
            />
          </div>
        ) : null}

        {requireReason ? (
          <div className="mt-4">
            <label htmlFor={reasonId} className="block text-xs font-medium text-slate-300">
              {reasonLabel}
            </label>
            <textarea
              id={reasonId}
              rows={2}
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder={reasonPlaceholder}
              className="mt-2 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            autoFocus={tone === "danger"}
            disabled={loading}
            onClick={onCancel}
            className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 bg-transparent px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={confirmDisabled}
            onClick={() => onConfirm(requireReason ? trimmedReason : undefined)}
            className={`min-h-10 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${meta.confirmBtn}`}
          >
            {loading ? "Memproses…" : confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
