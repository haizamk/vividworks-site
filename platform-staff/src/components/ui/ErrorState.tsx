// pragma: allowlist secret
import { AlertCircle, RotateCcw } from "lucide-react";

export type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
};

export function ErrorState({
  title = "Ralat berlaku",
  message,
  onRetry,
  retryLabel = "Cuba semula",
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-rose-100">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-rose-200/90">{message}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-500/25"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
