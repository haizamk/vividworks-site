// pragma: allowlist secret
import {
  Clock,
  Eye,
  FileSearch,
  Info,
  Layers,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { AuditDetailModal } from "@/components/audit/AuditDetailModal";
import {
  AccessDeniedState,
  DataTable,
  KpiMetricCard,
  StatusBadge,
  type DataTableColumn,
} from "@/components/ui";
import {
  AUDIT_MODULES,
  formatActionLabel,
  formatActorDisplay,
  formatCategoryLabel,
  formatTargetDisplay,
  getModuleMeta,
  inferModule,
  isBlockedOutcome,
} from "@/lib/auditCatalog";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import { auditEndpoint } from "@/lib/platformStaffPermissions";
import type {
  ApiError,
  AuditActor,
  AuditEventItem,
  AuditListResponse,
  AuditSummary,
  PaginationMeta,
} from "@/lib/platformStaffTypes";

export function AuditPage() {
  const { me } = usePlatformStaffAuth();
  const endpoint = auditEndpoint(me);
  const supportOnly = endpoint === "/audit-events/support";

  const [rows, setRows] = useState<AuditEventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [actors, setActors] = useState<AuditActor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState("created_desc");
  const [page, setPage] = useState(1);

  const [selectedEvent, setSelectedEvent] = useState<AuditEventItem | null>(null);

  const load = useCallback(async () => {
    if (!endpoint) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<AuditListResponse>(endpoint, {
        per_page: 15,
        page,
        q: search.trim() || undefined,
        module: moduleFilter || undefined,
        category: categoryFilter || undefined,
        actor_user_id: actorFilter || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        sort: sortBy || undefined,
      });
      setRows(res.data);
      setMeta({
        current_page: res.meta.current_page,
        last_page: res.meta.last_page,
        per_page: res.meta.per_page,
        total: res.meta.total,
      });
      if (res.meta.summary) setSummary(res.meta.summary);
      if (res.meta.actors) setActors(res.meta.actors);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan rekod audit.");
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, search, moduleFilter, categoryFilter, actorFilter, dateFrom, dateTo, sortBy]);

  useEffect(() => {
    void load();
  }, [load]);

  const computedSummary: AuditSummary = useMemo(() => {
    if (summary) return summary;
    return {
      total: meta?.total ?? rows.length,
      today: 0,
      blocked: rows.filter((r) => isBlockedOutcome(r)).length,
      modules_count: new Set(rows.map((r) => inferModule(r))).size,
    };
  }, [summary, meta, rows]);

  const hasFilters = Boolean(
    search || moduleFilter || categoryFilter || actorFilter || dateFrom || dateTo || sortBy !== "created_desc",
  );

  function resetFilters() {
    setSearch("");
    setModuleFilter("");
    setCategoryFilter("");
    setActorFilter("");
    setDateFrom("");
    setDateTo("");
    setSortBy("created_desc");
    setPage(1);
  }

  const columns: DataTableColumn<AuditEventItem>[] = [
    {
      key: "action",
      header: "Tindakan",
      render: (row) => {
        const blocked = isBlockedOutcome(row);
        return (
          <div className="min-w-0 max-w-xs">
            <p className={`font-semibold ${blocked ? "text-rose-200" : "text-slate-100"}`}>
              {formatActionLabel(row.action)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">{formatCategoryLabel(row.category)}</p>
          </div>
        );
      },
    },
    {
      key: "actor",
      header: "Pelaku",
      render: (row) => {
        const actor = formatActorDisplay(row);
        return (
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-slate-100">{actor.name}</p>
            {actor.email ? <p className="truncate text-[11px] text-slate-400">{actor.email}</p> : null}
          </div>
        );
      },
    },
    {
      key: "module",
      header: "Modul",
      render: (row) => {
        const mod = getModuleMeta(inferModule(row));
        return (
          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${mod.badgeClass}`}>
            {mod.label}
          </span>
        );
      },
    },
    {
      key: "target",
      header: "Sasaran",
      render: (row) => (
        <span className="line-clamp-2 max-w-[220px] text-xs text-slate-200">
          {formatTargetDisplay(row)}
        </span>
      ),
    },
    {
      key: "outcome",
      header: "Keputusan",
      render: (row) => {
        const blocked = isBlockedOutcome(row);
        return (
          <StatusBadge
            status={blocked ? "failed" : "completed"}
            label={blocked ? "Disekat" : "Berjaya"}
            size="sm"
          />
        );
      },
    },
    {
      key: "created_at",
      header: "Tarikh & Masa",
      render: (row) => (
        <span className="vw-tabular-nums whitespace-nowrap text-xs text-slate-300">
          {formatDateTime(row.created_at)}
        </span>
      ),
    },
    {
      key: "detail",
      header: "Butiran",
      align: "right",
      render: (row) => (
        <button
          type="button"
          onClick={() => setSelectedEvent(row)}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400/25 bg-[#0B1324] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-400/50 hover:text-emerald-300"
        >
          <Eye size={13} />
          Lihat Butiran
        </button>
      ),
    },
  ];

  if (!endpoint) {
    return (
      <AccessDeniedState
        title="Akses Rekod Audit Dihadkan"
        message="Akaun anda tidak mempunyai kebenaran untuk menyemak rekod audit platform."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-emerald-400 uppercase">
            Pentadbiran &amp; Pematuhan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Rekod Audit
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {supportOnly
              ? "Semakan rekod tindakan sokongan yang dibenarkan untuk peranan anda."
              : "Pusat pemeriksaan bukti tindakan pentadbiran merentas seluruh platform GOSME."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300">
            <Lock size={13} />
            Baca Sahaja (Kekal)
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800/80"
          >
            <RefreshCw size={15} />
            Muat Semula
          </button>
        </div>
      </div>

      {supportOnly ? (
        <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-xs text-cyan-100">
          <Info size={16} className="mt-0.5 shrink-0 text-cyan-300" />
          <span>
            Paparan ini ditapis secara automatik di backend mengikut skop sokongan yang dibenarkan. Rekod
            pentadbiran sensitif di luar skop sokongan tidak dipaparkan.
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiMetricCard
          title="Jumlah Rekod"
          value={computedSummary.total}
          description="Dalam skop akses semasa"
          icon={<FileSearch size={18} />}
          tone="cyan"
        />
        <KpiMetricCard
          title="Rekod Hari Ini"
          value={computedSummary.today}
          description="Tindakan direkod hari ini"
          icon={<Clock size={18} />}
          tone="emerald"
        />
        <KpiMetricCard
          title="Tindakan Disekat"
          value={computedSummary.blocked}
          description="Cubaan tanpa kebenaran / SA"
          icon={<ShieldAlert size={18} />}
          tone="rose"
        />
        <KpiMetricCard
          title="Modul Terlibat"
          value={computedSummary.modules_count}
          description="Bilangan modul direkodkan"
          icon={<Layers size={18} />}
          tone="amber"
        />
      </div>

      <section className="space-y-4 rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4 sm:p-5">
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <select
            aria-label="Tapis mengikut modul"
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="">Semua Modul</option>
            {AUDIT_MODULES.filter((m) => m.value !== "system").map((mod) => (
              <option key={mod.value} value={mod.value}>
                {mod.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Tapis mengikut kategori"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            <option value="mutation">Tindakan Pentadbiran</option>
            <option value="view">Akses &amp; Semakan</option>
            <option value="security">Sekuriti &amp; Sekatan</option>
          </select>

          <select
            aria-label="Tapis mengikut pelaku"
            value={actorFilter}
            onChange={(e) => {
              setActorFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="">Semua Pelaku</option>
            {actors.map((actor) => (
              <option key={actor.id} value={actor.id}>
                {actor.name || actor.email || actor.id}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Tarikh mula"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          />

          <input
            type="date"
            aria-label="Tarikh akhir"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          />

          <select
            aria-label="Susun rekod audit"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
          >
            <option value="created_desc">Terkini Dahulu</option>
            <option value="created_asc">Terlama Dahulu</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          loading={loading}
          error={error}
          onRetry={() => void load()}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Cari nama, e-mel, tindakan atau sasaran..."
          emptyTitle="Tiada rekod audit ditemui"
          emptyDescription="Tiada rekod audit yang sepadan dengan carian atau penapis semasa."
          pagination={meta}
          onPageChange={(nextPage) => setPage(nextPage)}
          toolbar={
            hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 px-3 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5"
              >
                <RotateCcw size={13} />
                Set Semula Penapis
              </button>
            ) : null
          }
          renderMobileCard={(row) => {
            const blocked = isBlockedOutcome(row);
            const actor = formatActorDisplay(row);
            const mod = getModuleMeta(inferModule(row));
            return (
              <article className="space-y-3 rounded-2xl border border-slate-400/15 bg-[#0B1324] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${blocked ? "text-rose-200" : "text-slate-100"}`}>
                      {formatActionLabel(row.action)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{actor.name}</p>
                  </div>
                  <StatusBadge
                    status={blocked ? "failed" : "completed"}
                    label={blocked ? "Disekat" : "Berjaya"}
                    size="sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${mod.badgeClass}`}>
                    {mod.label}
                  </span>
                  <span className="text-[11px] text-slate-400">{formatDateTime(row.created_at)}</span>
                </div>

                <p className="text-xs text-slate-300">{formatTargetDisplay(row)}</p>

                <button
                  type="button"
                  onClick={() => setSelectedEvent(row)}
                  className="inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Eye size={13} />
                  Lihat Butiran
                </button>
              </article>
            );
          }}
        />
      </section>

      <AuditDetailModal
        event={selectedEvent}
        detailBasePath={endpoint}
        me={me}
        onClose={() => setSelectedEvent(null)}
      />
    </div>
  );
}
