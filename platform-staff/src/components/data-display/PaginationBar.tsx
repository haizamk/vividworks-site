// pragma: allowlist secret
import type { PaginationMeta } from "@/lib/platformStaffTypes";

export function PaginationBar({
  meta,
  onPage,
}: {
  meta: PaginationMeta | null;
  onPage: (page: number) => void;
}) {
  if (!meta || meta.last_page <= 1) return null;
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm text-muted">
      <span className="vw-tabular-nums">
        Page {meta.current_page} of {meta.last_page} ({meta.total} total)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={meta.current_page <= 1}
          className="min-h-9 cursor-pointer rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-vivid-navy transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onPage(meta.current_page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={meta.current_page >= meta.last_page}
          className="min-h-9 cursor-pointer rounded-xl border border-line bg-white px-3.5 py-1.5 text-xs font-semibold text-vivid-navy transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onPage(meta.current_page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}
