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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-400/15 pt-4 text-xs text-slate-400">
      <span className="vw-tabular-nums">
        Halaman {meta.current_page} daripada {meta.last_page} ({meta.total} rekod)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={meta.current_page <= 1}
          className="min-h-9 cursor-pointer rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onPage(meta.current_page - 1)}
        >
          Sebelum
        </button>
        <button
          type="button"
          disabled={meta.current_page >= meta.last_page}
          className="min-h-9 cursor-pointer rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onPage(meta.current_page + 1)}
        >
          Seterusnya
        </button>
      </div>
    </div>
  );
}
