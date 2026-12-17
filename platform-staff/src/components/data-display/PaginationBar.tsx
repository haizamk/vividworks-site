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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
      <span>
        Page {meta.current_page} of {meta.last_page} ({meta.total} total)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={meta.current_page <= 1}
          className="rounded-md border px-3 py-1 disabled:opacity-40"
          onClick={() => onPage(meta.current_page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          disabled={meta.current_page >= meta.last_page}
          className="rounded-md border px-3 py-1 disabled:opacity-40"
          onClick={() => onPage(meta.current_page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  );
}