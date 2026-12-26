// pragma: allowlist secret
export type LoadingSkeletonProps = {
  variant?: "page" | "table" | "cards" | "inline";
  rows?: number;
  label?: string;
};

export function LoadingSkeleton({
  variant = "table",
  rows = 5,
  label = "Memuatkan data…",
}: LoadingSkeletonProps) {
  if (variant === "inline") {
    return (
      <div role="status" aria-label={label} className="inline-flex items-center gap-2 text-xs text-slate-400">
        <span className="size-3.5 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" aria-hidden="true" />
        <span>{label}</span>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div role="status" aria-label={label} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <span className="sr-only">{label}</span>
        {Array.from({ length: Math.max(1, rows) }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5"
          >
            <div className="h-3 w-24 rounded bg-slate-700/70" />
            <div className="mt-4 h-8 w-20 rounded bg-slate-700/70" />
            <div className="mt-4 h-3 w-32 rounded bg-slate-800/80" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === "page") {
    return (
      <div role="status" aria-label={label} className="space-y-5">
        <span className="sr-only">{label}</span>
        <div className="animate-pulse space-y-2">
          <div className="h-7 w-56 rounded-lg bg-slate-700/60" />
          <div className="h-4 w-80 max-w-full rounded bg-slate-800/70" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-400/15 bg-[#101B2E]"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-slate-400/15 bg-[#101B2E]" />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className="overflow-hidden rounded-2xl border border-slate-400/15 bg-[#101B2E]"
    >
      <span className="sr-only">{label}</span>
      <div className="border-b border-slate-400/15 bg-[#0D1628] px-4 py-3">
        <div className="h-3 w-40 animate-pulse rounded bg-slate-700/60" />
      </div>
      <div className="divide-y divide-slate-400/10">
        {Array.from({ length: Math.max(1, rows) }).map((_, i) => (
          <div key={i} className="flex animate-pulse items-center gap-4 px-4 py-3.5">
            <div className="size-8 shrink-0 rounded-full bg-slate-700/60" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 rounded bg-slate-700/60" />
              <div className="h-2.5 w-1/2 rounded bg-slate-800/80" />
            </div>
            <div className="h-5 w-16 rounded-full bg-slate-700/50" />
          </div>
        ))}
      </div>
    </div>
  );
}
