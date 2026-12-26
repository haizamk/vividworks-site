// pragma: allowlist secret
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import type { PaginationMeta } from "@/lib/platformStaffTypes";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { LoadingSkeleton } from "./LoadingSkeleton";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;
  sortValue?: (row: T) => string | number | null | undefined;
  align?: "left" | "center" | "right";
  hideOnMobile?: boolean;
  headerClassName?: string;
  cellClassName?: string;
};

export type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  pagination?: PaginationMeta | null;
  onPageChange?: (page: number) => void;
  renderMobileCard?: (row: T) => ReactNode;
  caption?: string;
};

type SortState = {
  key: string;
  direction: "asc" | "desc";
} | null;

const ALIGN_CLASS = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = "Tiada rekod ditemui",
  emptyDescription = "Cuba laraskan carian atau penapis anda untuk melihat rekod lain.",
  searchValue,
  onSearchChange,
  searchPlaceholder = "Cari rekod…",
  toolbar,
  pagination,
  onPageChange,
  renderMobileCard,
  caption,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(null);

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;

    const getValue = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getValue(a);
      const bv = getValue(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;

      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv), "ms", { numeric: true });
      return sort.direction === "asc" ? cmp : -cmp;
    });
  }, [rows, columns, sort]);

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: "asc" };
      if (prev.direction === "asc") return { key, direction: "desc" };
      return null;
    });
  };

  const hasHeaderBar = Boolean(onSearchChange || toolbar);

  return (
    <div className="space-y-4">
      {hasHeaderBar ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {onSearchChange ? (
            <label className="relative block w-full sm:max-w-xs">
              <span className="sr-only">{searchPlaceholder}</span>
              <Search
                size={15}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-emerald-400/60 focus:outline-none"
              />
            </label>
          ) : (
            <div />
          )}
          {toolbar ? <div className="flex flex-wrap items-center gap-2">{toolbar}</div> : null}
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={onRetry} /> : null}
      {loading ? <LoadingSkeleton variant="table" rows={5} /> : null}

      {!loading && !error && sortedRows.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : null}

      {!loading && !error && sortedRows.length > 0 ? (
        <>
          {renderMobileCard ? (
            <div className="space-y-3 md:hidden">
              {sortedRows.map((row) => (
                <div
                  key={rowKey(row)}
                  className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]"
                >
                  {renderMobileCard(row)}
                </div>
              ))}
            </div>
          ) : null}

          <div
            className={`overflow-hidden rounded-2xl border border-slate-400/15 bg-[#101B2E] shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] ${
              renderMobileCard ? "hidden md:block" : "block"
            }`}
          >
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                {caption ? <caption className="sr-only">{caption}</caption> : null}
                <thead>
                  <tr className="border-b border-slate-400/15 bg-[#0D1628]">
                    {columns.map((col) => {
                      const activeSort = sort?.key === col.key ? sort.direction : null;
                      const ariaSort = col.sortable
                        ? activeSort === "asc"
                          ? "ascending"
                          : activeSort === "desc"
                            ? "descending"
                            : "none"
                        : undefined;

                      return (
                        <th
                          key={col.key}
                          scope="col"
                          aria-sort={ariaSort}
                          className={`px-4 py-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase whitespace-nowrap ${
                            ALIGN_CLASS[col.align ?? "left"]
                          } ${col.hideOnMobile ? "hidden md:table-cell" : ""} ${col.headerClassName ?? ""}`}
                        >
                          {col.sortable && col.sortValue ? (
                            <button
                              type="button"
                              onClick={() => toggleSort(col.key)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 uppercase transition-colors hover:text-slate-100 ${
                                col.align === "right" ? "flex-row-reverse" : ""
                              }`}
                            >
                              <span>{col.header}</span>
                              {activeSort === "asc" ? (
                                <ArrowUp size={13} className="text-emerald-400" aria-hidden="true" />
                              ) : activeSort === "desc" ? (
                                <ArrowDown size={13} className="text-emerald-400" aria-hidden="true" />
                              ) : (
                                <ArrowUpDown size={13} className="opacity-50" aria-hidden="true" />
                              )}
                            </button>
                          ) : (
                            col.header
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-400/10">
                  {sortedRows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      className="transition-colors hover:bg-white/[0.03]"
                    >
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-4 py-3.5 text-slate-200 ${
                            ALIGN_CLASS[col.align ?? "left"]
                          } ${col.hideOnMobile ? "hidden md:table-cell" : ""} ${col.cellClassName ?? ""}`}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {pagination && onPageChange ? (
            <PaginationBar meta={pagination} onPage={onPageChange} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
