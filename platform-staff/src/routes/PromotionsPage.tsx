// pragma: allowlist secret
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Tag,
  TicketPercent,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import {
  ActionMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  useToast,
  type ActionMenuItem,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";
import { PromotionFormDialog, type PromotionRecord } from "./PromotionFormDialog";

type PromotionsMeta = {
  total: number;
  filtered_total?: number;
  active_count: number;
  total_redemptions: number;
};

type PromotionsResponse = {
  data: PromotionRecord[];
  meta: PromotionsMeta;
};

function formatDiscount(item: PromotionRecord): string {
  return item.discount_type === "percent"
    ? `${item.discount_value}%`
    : `${item.currency || "RM"} ${Number(item.discount_value).toFixed(2)}`;
}

function formatPlanLabel(plan: PromotionRecord["plan_code"]): string {
  if (!plan) return "Semua Pelan";
  if (plan === "starter") return "Starter";
  if (plan === "grow") return "Grow";
  if (plan === "pro") return "Pro";
  return plan;
}

function formatValidity(item: PromotionRecord): string {
  const start = item.starts_at ? item.starts_at.slice(0, 10) : null;
  const end = item.ends_at ? item.ends_at.slice(0, 10) : null;
  if (start && end) return `${start} - ${end}`;
  if (end) return `Hingga ${end}`;
  if (start) return `Mula ${start}`;
  return "Tiada tarikh luput";
}

function PromotionDetailDialog({
  item,
  onClose,
}: {
  item: PromotionRecord | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      dialog.returnValue = "";
    }
  }, [item]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
      }}
      className="m-auto w-[min(94vw,30rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      {item ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                aria-hidden="true"
              >
                <TicketPercent size={19} />
              </span>
              <div>
                <h2 id={titleId} className="font-mono text-base font-semibold text-slate-50">
                  {item.code}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">{item.label}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup butiran"
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Nilai Diskaun
              </p>
              <p className="mt-1 text-sm font-semibold text-emerald-300">{formatDiscount(item)}</p>
            </div>
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Pelan Layak
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-100">
                {formatPlanLabel(item.plan_code)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Status
              </p>
              <div className="mt-1.5">
                <StatusBadge
                  status={item.is_active ? "active" : "inactive"}
                  label={item.is_active ? "Aktif" : "Nyahaktif"}
                />
              </div>
            </div>
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Penebusan
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-100">
                {item.redemptions_count} / {item.max_redemptions ?? "Tiada had"}
              </p>
            </div>
          </div>

          <div className="mt-3 space-y-2 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Jenis Diskaun</span>
              <span className="font-medium text-slate-100">
                {item.discount_type === "percent" ? "Peratus (%)" : "Amaun Tetap (RM)"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Tempoh Sah</span>
              <span className="font-medium text-slate-100">{formatValidity(item)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Papar di Frontpage</span>
              <span className="font-medium text-slate-100">
                {item.show_on_frontpage ? "Ya (Dipaparkan)" : "Tidak (Tersorok)"}
              </span>
            </div>
            {item.created_at ? (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Tarikh Dicipta</span>
                <span className="text-slate-200">{formatDateTime(item.created_at)}</span>
              </div>
            ) : null}
          </div>

          {item.description ? (
            <div className="mt-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3.5 text-xs">
              <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                Penerangan
              </p>
              <p className="mt-1.5 leading-relaxed text-slate-300">{item.description}</p>
            </div>
          ) : null}

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-400/25 bg-[#0B1324] px-4 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800/80"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

export function PromotionsPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission(me, "promotions.manage");

  const [items, setItems] = useState<PromotionRecord[]>([]);
  const [meta, setMeta] = useState<PromotionsMeta>({
    total: 0,
    filtered_total: 0,
    active_count: 0,
    total_redemptions: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PromotionRecord | null>(null);
  const [viewing, setViewing] = useState<PromotionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PromotionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(searchInput.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<PromotionsResponse>("/promotions", {
        q: query || undefined,
        status: statusFilter || undefined,
        plan_code: planFilter || undefined,
        discount_type: typeFilter || undefined,
      });
      setItems(Array.isArray(res.data) ? res.data : []);
      setMeta(
        res.meta ?? {
          total: res.data?.length ?? 0,
          active_count: (res.data ?? []).filter((p) => p.is_active).length,
          total_redemptions: (res.data ?? []).reduce((a, b) => a + b.redemptions_count, 0),
        },
      );
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan senarai promosi.");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, planFilter, typeFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleField = useCallback(
    async (item: PromotionRecord, field: "is_active" | "show_on_frontpage") => {
      try {
        const nextVal = !item[field];
        await platformStaffApi.patch(`/promotions/${item.id}`, { [field]: nextVal });
        pushToast({
          tone: "success",
          title:
            field === "is_active"
              ? nextVal
                ? `Promosi ${item.code} diaktifkan`
                : `Promosi ${item.code} dinyahaktifkan`
              : nextVal
                ? `Promosi ${item.code} dipaparkan di frontpage`
                : `Promosi ${item.code} disorokkan dari frontpage`,
        });
        await load();
      } catch (e) {
        pushToast({
          tone: "error",
          title: "Gagal mengemas kini promosi",
          description: (e as ApiError).message,
        });
      }
    },
    [load, pushToast],
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await platformStaffApi.delete(`/promotions/${deleteTarget.id}`);
      pushToast({
        tone: "success",
        title: `Kod promosi ${deleteTarget.code} dipadam`,
      });
      setDeleteTarget(null);
      await load();
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Gagal memadam promosi",
        description: (e as ApiError).message,
      });
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, load, pushToast]);

  const buildMenuItems = useCallback(
    (item: PromotionRecord): ActionMenuItem[] => {
      const actions: ActionMenuItem[] = [
        {
          id: "view",
          label: "Lihat Butiran",
          icon: <Eye size={14} aria-hidden="true" />,
          onSelect: () => setViewing(item),
        },
      ];
      if (canManage) {
        actions.push(
          {
            id: "edit",
            label: "Edit Promosi",
            icon: <Pencil size={14} aria-hidden="true" />,
            onSelect: () => {
              setEditing(item);
              setFormOpen(true);
            },
          },
          {
            id: "toggle-active",
            label: item.is_active ? "Nyahaktifkan" : "Aktifkan",
            icon: <CheckCircle2 size={14} aria-hidden="true" />,
            onSelect: () => void toggleField(item, "is_active"),
          },
          {
            id: "toggle-frontpage",
            label: item.show_on_frontpage ? "Sorok dari Frontpage" : "Papar di Frontpage",
            icon: item.show_on_frontpage ? (
              <EyeOff size={14} aria-hidden="true" />
            ) : (
              <Eye size={14} aria-hidden="true" />
            ),
            onSelect: () => void toggleField(item, "show_on_frontpage"),
          },
          {
            id: "delete",
            label: "Padam Promosi",
            icon: <Trash2 size={14} aria-hidden="true" />,
            tone: "danger",
            separatorBefore: true,
            onSelect: () => setDeleteTarget(item),
          },
        );
      }
      return actions;
    },
    [canManage, toggleField],
  );

  const columns: DataTableColumn<PromotionRecord>[] = useMemo(
    () => [
      {
        key: "code",
        header: "Kod & Kempen",
        render: (item) => (
          <div className="flex items-center gap-3">
            <span
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
              aria-hidden="true"
            >
              <Tag size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-mono text-sm font-semibold text-slate-50">{item.code}</p>
              <p className="truncate text-xs text-slate-400">{item.label}</p>
            </div>
          </div>
        ),
      },
      {
        key: "discount",
        header: "Diskaun",
        hideOnMobile: true,
        render: (item) => (
          <div>
            <p className="text-sm font-semibold text-emerald-300">{formatDiscount(item)}</p>
            <p className="text-[11px] text-slate-400">
              {item.discount_type === "percent" ? "Peratus" : "Amaun tetap"}
            </p>
          </div>
        ),
      },
      {
        key: "plan",
        header: "Pelan & Tempoh",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (item) => (
          <div>
            <p className="text-xs font-medium text-slate-200">{formatPlanLabel(item.plan_code)}</p>
            <p className="text-[11px] text-slate-400">{formatValidity(item)}</p>
          </div>
        ),
      },
      {
        key: "redemptions",
        header: "Penebusan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (item) => (
          <span className="font-mono text-xs text-slate-200">
            {item.redemptions_count} / {item.max_redemptions ?? "∞"}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (item) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge
              status={item.is_active ? "active" : "inactive"}
              label={item.is_active ? "Aktif" : "Nyahaktif"}
            />
            {item.show_on_frontpage ? (
              <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                Frontpage
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (item) => (
          <ActionMenu
            triggerLabel={`Tindakan untuk ${item.code}`}
            items={buildMenuItems(item)}
          />
        ),
      },
    ],
    [buildMenuItems],
  );

  const hasFilters = Boolean(query || statusFilter || planFilter || typeFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            KOMERSIAL &bull; PROMOSI
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Promosi</h1>
          <p className="mt-1 text-sm text-slate-400">
            Urus kod diskaun, tempoh sah kempen dan paparan pengumuman halaman utama.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/35 hover:bg-slate-800/80 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>Muat Semula</span>
          </button>
          {canManage ? (
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Tambah Promosi</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricCard
          title="Jumlah Kod Promosi"
          value={meta.total}
          description="Semua kod diskaun berdaftar"
          icon={<Tag size={18} aria-hidden="true" />}
          tone="cyan"
        />
        <KpiMetricCard
          title="Kod Aktif"
          value={meta.active_count}
          description="Boleh ditebus oleh pelanggan"
          icon={<CheckCircle2 size={18} aria-hidden="true" />}
          tone="emerald"
        />
        <KpiMetricCard
          title="Jumlah Penebusan"
          value={meta.total_redemptions}
          description="Rekod penggunaan terkumpul"
          icon={<TrendingUp size={18} aria-hidden="true" />}
          tone="slate"
        />
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative block min-w-0 lg:col-span-2">
            <span className="sr-only">Cari kod atau label promosi</span>
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari kod atau label kempen…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Promosi</span>
            <select
              aria-label="Penapis Status Promosi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nyahaktif</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Pelan Promosi</span>
            <select
              aria-label="Penapis Pelan Promosi"
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Pelan</option>
              <option value="all_plans">Terbuka (Tiada Had)</option>
              <option value="starter">Starter</option>
              <option value="grow">Grow</option>
              <option value="pro">Pro</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Jenis Diskaun</span>
            <select
              aria-label="Penapis Jenis Diskaun"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Jenis</option>
              <option value="percent">Peratus (%)</option>
              <option value="fixed">Tetap (RM)</option>
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>{items.length} kod promosi dipaparkan</span>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setQuery("");
                setStatusFilter("");
                setPlanFilter("");
                setTypeFilter("");
              }}
              className="cursor-pointer font-medium text-emerald-300 hover:text-emerald-200"
            >
              Set semula penapis
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState title="Gagal memuatkan promosi" message={error} onRetry={() => void load()} />
      ) : loading && items.length === 0 ? (
        <LoadingSkeleton variant="table" rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          title={hasFilters ? "Tiada promosi sepadan" : "Belum ada kod promosi"}
          description={
            hasFilters
              ? "Cuba ubah kata carian atau penapis yang dipilih."
              : "Cipta kod diskaun pertama anda untuk kempen pemasaran GOSME."
          }
          action={
            canManage && !hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Tambah Promosi</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <DataTable
          caption="Senarai kod promosi"
          columns={columns}
          rows={items}
          rowKey={(item) => item.id}
          renderMobileCard={(item) => (
            <div className="space-y-3 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-semibold text-slate-50">
                    {item.code}
                  </p>
                  <p className="truncate text-xs text-slate-400">{item.label}</p>
                </div>
                <ActionMenu
                  triggerLabel={`Tindakan untuk ${item.code}`}
                  items={buildMenuItems(item)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={item.is_active ? "active" : "inactive"}
                  label={item.is_active ? "Aktif" : "Nyahaktif"}
                />
                <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  {formatDiscount(item)}
                </span>
                <span className="rounded-full border border-slate-400/20 px-2.5 py-0.5 text-[11px] text-slate-300">
                  {formatPlanLabel(item.plan_code)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{formatValidity(item)}</span>
                <span className="font-mono">
                  {item.redemptions_count}/{item.max_redemptions ?? "∞"}
                </span>
              </div>
            </div>
          )}
        />
      )}

      <PromotionFormDialog
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={(promo, mode) => {
          setFormOpen(false);
          setEditing(null);
          pushToast({
            tone: "success",
            title:
              mode === "edit"
                ? `Promosi ${promo.code} dikemas kini`
                : `Promosi ${promo.code} berjaya ditambah`,
          });
          void load();
        }}
      />

      <PromotionDetailDialog item={viewing} onClose={() => setViewing(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Padam Kod Promosi"
        description={
          deleteTarget
            ? `Padam kod promosi "${deleteTarget.code}" secara kekal? Pelanggan tidak lagi dapat menggunakan kod ini.`
            : ""
        }
        confirmLabel="Padam Promosi"
        tone="danger"
        loading={deleting}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
