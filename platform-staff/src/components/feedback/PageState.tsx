// pragma: allowlist secret
import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6 border-b border-line pb-4">
      <h1 className="text-2xl font-bold tracking-tight text-vivid-navy">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="animate-pulse rounded-2xl border border-line bg-white p-8 text-sm text-muted shadow-card">
      {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-[#F2BCC6] bg-[#FDF1F3] p-4 text-sm text-[#9F1D35]"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{message}</p>
        {onRetry ? (
          <button
            type="button"
            className="mt-2.5 cursor-pointer rounded-lg border border-[#F2BCC6] bg-white px-3 py-1 text-xs font-semibold text-[#9F1D35] hover:bg-[#FDF1F3]"
            onClick={onRetry}
          >
            Retry
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
      {children}
    </div>
  );
}
