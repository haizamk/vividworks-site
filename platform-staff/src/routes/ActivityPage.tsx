// pragma: allowlist secret
import {
  Activity,
  Building2,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  Globe,
  Info,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { AuditDetailModal } from "@/components/audit/AuditDetailModal";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import {
  AccessDeniedState,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
} from "@/components/ui";
import {
  AUDIT_MODULES,
  formatActivitySentence,
  formatActorDisplay,
  getModuleMeta,
  inferModule,
  isBlockedOutcome,
  resolveTargetLink,
  type AuditModuleKey,
} from "@/lib/auditCatalog";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import { auditEndpoint } from "@/lib/platformStaffPermissions";
import type {
  ApiError,
  AuditEventItem,
  AuditListResponse,
  PaginationMeta,
} from "@/lib/platformStaffTypes";

type DatePreset = "all" | "today" | "7d" | "30d";

function dateIsoDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function groupHeading(iso: string | null): string {
  if (!iso) return "Tarikh Tidak Direkod";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Tarikh Tidak Direkod";

  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  const rowKey = d.toISOString().slice(0, 10);

  if (rowKey === todayKey) return "Hari Ini";
  if (rowKey === yesterdayKey) return "Semalam";
  return d.toLocaleDateString("ms-MY", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ModuleIcon({ mod }: { mod: AuditModuleKey }) {
  switch (mod) {
    case "customers":
      return <Users size={15} />;
    case "business_accounts":
      return <Building2 size={15} />;
    case "websites":
      return <Globe size={15} />;
    case "promotions":
      return <Tag size={15} />;
    case "billing":
      return <CreditCard size={15} />;
    case "tickets":
    case "inquiries":
      return <MessageSquare size={15} />;
    case "staff":
      return <ShieldCheck size={15} />;
    case "security":
      return <ShieldAlert size={15} />;
    default:
      return <Activity size={15} />;
  }
}

export function ActivityPage() {
  const { me } = usePlatformStaffAuth();
  const endpoint = auditEndpoint(me);
  const supportOnly = endpoint === "/audit-events/support";

  const [rows, setRows] = useState<AuditEventItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [preset, setPreset] = useState<DatePreset>("all");
  const [moduleFilter, setModuleFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  const [selectedEvent, setSelectedEvent] = useState<AuditEventItem | null>(null);

  const dateFrom = useMemo(() => {
    if (preset === "today") return dateIsoDaysAgo(0);
    if (preset === "7d") return dateIsoDaysAgo(6);
    if (preset === "30d") return dateIsoDaysAgo(29);
    return undefined;
  }, [preset]);

  const load = useCallback(async () => {
    if (!endpoint) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<AuditListResponse>(endpoint, {
        per_page: 20,
        page,
        q: search.trim() || undefined,
        module: moduleFilter || undefined,
        category: categoryFilter || undefined,
        date_from: dateFrom,
        sort: "created_desc",
      });
      setRows(res.data);
      setMeta({
        current_page: res.meta.current_page,
        last_page: res.meta.last_page,
        per_page: res.meta.per_page,
        total: res.meta.total,
      });
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan rekod aktiviti.");
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, search, moduleFilter, categoryFilter, dateFrom]);

  useEffect(() => {
    void load();
  }, [load]);

  const grouped = useMemo(() => {
    const map = new Map<string, AuditEventItem[]>();
    for (const row of rows) {
      const heading = groupHeading(row.created_at);
      const list = map.get(heading) ?? [];
      list.push(row);
      map.set(heading, list);
    }
    return Array.from(map.entries());
  }, [rows]);

  const hasFilters = Boolean(search || preset !== "all" || moduleFilter || categoryFilter);

  function resetFilters() {
    setSearch("");
    setPreset("all");
    setModuleFilter("");
    setCategoryFilter("");
    setPage(1);
  }

  if (!endpoint) {
    return (
      <AccessDeniedState
        title="Akses Rekod Aktiviti Dihadkan"
        message="Akaun anda tidak mempunyai kebenaran untuk memantau rekod aktiviti platform."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-cyan-400 uppercase">
            Pemantauan Harian
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Rekod Aktiviti
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Kronologi ringkas perubahan dan aktiviti sebenar platform GOSME mengikut tarikh.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800/80"
        >
          <RefreshCw size={15} />
          Muat Semula
        </button>
      </div>

      {supportOnly ? (
        <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-xs text-cyan-100">
          <Info size={16} className="mt-0.5 shrink-0 text-cyan-300" />
          <span>
            Paparan garis masa ini hanya memaparkan aktiviti sokongan yang dibenarkan untuk peranan anda.
          </span>
        </div>
      ) : null}

      <section className="space-y-4 rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Penapis tempoh aktiviti">
            {(
              [
                { id: "all", label: "Semua Tempoh" },
                { id: "today", label: "Hari Ini" },
                { id: "7d", label: "7 Hari Terakhir" },
                { id: "30d", label: "30 Hari Terakhir" },
              ] as const
            ).map((opt) => {
              const active = preset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPreset(opt.id);
                    setPage(1);
                  }}
                  className={`min-h-9 cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    active
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-400/20 bg-[#0B1324] text-slate-300 hover:text-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative block w-full sm:w-56">
              <span className="sr-only">Cari aktiviti</span>
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari aktiviti atau pelaku..."
                className="min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
              />
            </label>

            <select
              aria-label="Tapis kategori aktiviti"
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
              aria-label="Tapis modul aktiviti"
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

            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl border border-slate-400/20 px-3 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                <RotateCcw size={13} />
                Set Semula
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="cards" rows={4} label="Memuatkan kronologi aktiviti..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : grouped.length === 0 ? (
          <EmptyState
            title="Tiada aktiviti ditemui"
            description="Tiada aktiviti sebenar direkodkan bagi tempoh atau penapis yang dipilih."
          />
        ) : (
          <div className="space-y-6 pt-2">
            {grouped.map(([heading, events]) => (
              <div key={heading} className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/20 bg-[#0B1324] px-3 py-1 text-xs font-bold text-slate-200">
                    <Clock size={12} className="text-cyan-400" />
                    {heading}
                  </span>
                  <span className="h-px flex-1 bg-slate-400/15" aria-hidden="true" />
                  <span className="text-[11px] text-slate-500">{events.length} aktiviti</span>
                </div>

                <ol className="relative space-y-3 border-l border-slate-400/20 pl-5 sm:pl-6">
                  {events.map((event) => {
                    const modKey = inferModule(event);
                    const modMeta = getModuleMeta(modKey);
                    const actor = formatActorDisplay(event);
                    const blocked = isBlockedOutcome(event);
                    const targetLink = resolveTargetLink(event, me);

                    return (
                      <li key={event.id} className="relative">
                        <span
                          className={`absolute top-3 -left-[33px] grid size-7 place-items-center rounded-full border sm:-left-[37px] ${
                            blocked
                              ? "border-rose-500/40 bg-[#1B1018] text-rose-300"
                              : "border-emerald-500/35 bg-[#0C1D24] text-emerald-300"
                          }`}
                          aria-hidden="true"
                        >
                          <ModuleIcon mod={modKey} />
                        </span>

                        <article className="flex flex-col gap-3 rounded-2xl border border-slate-400/15 bg-[#0B1324] p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <p className={`text-sm font-medium leading-snug ${blocked ? "text-rose-100" : "text-slate-100"}`}>
                              {formatActivitySentence(event)}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className={`inline-flex rounded-full border px-2 py-0.5 font-semibold ${modMeta.badgeClass}`}>
                                {modMeta.label}
                              </span>
                              <StatusBadge
                                status={blocked ? "failed" : "completed"}
                                label={blocked ? "Disekat" : "Berjaya"}
                                size="sm"
                              />
                              <span className="text-slate-400">
                                Oleh: <strong className="font-semibold text-slate-300">{actor.name}</strong>
                              </span>
                              <span className="vw-tabular-nums text-slate-500">
                                {formatDateTime(event.created_at)}
                              </span>
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            {targetLink ? (
                              <Link
                                to={targetLink.to}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                              >
                                {targetLink.label}
                                <ExternalLink size={12} />
                              </Link>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(event)}
                              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-400/20 px-3 text-xs font-semibold text-slate-200 hover:bg-white/5"
                            >
                              <Eye size={12} />
                              Butiran
                            </button>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </div>
            ))}

            {meta ? (
              <div className="pt-2">
                <PaginationBar meta={meta} onPage={(nextPage) => setPage(nextPage)} />
              </div>
            ) : null}
          </div>
        )}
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
