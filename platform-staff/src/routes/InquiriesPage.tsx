// pragma: allowlist secret
import {
  ArrowLeft,
  Building2,
  Calendar,
  Download,
  Eye,
  Info,
  Mail,
  MessageSquareText,
  RefreshCw,
  Search,
  Tag,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import {
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  useToast,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

export type InquiryRecord = {
  id: string;
  name: string;
  email: string;
  business: string;
  plan: string;
  message: string;
  created_at: string | null;
};

type InquiriesSummary = {
  total: number;
  last_7_days: number;
  with_plan: number;
  plans: string[];
};

type InquiryActivity = {
  id: string;
  action: string;
  actor_name?: string | null;
  actor_email?: string | null;
  created_at?: string | null;
};

type InquiriesListResponse = {
  data: InquiryRecord[];
  meta: PaginationMeta;
  summary?: InquiriesSummary;
};

export function InquiriesPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const canExport = hasPermission(me, "inquiries.export");

  const [rows, setRows] = useState<InquiryRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<InquiriesSummary>({
    total: 0,
    last_7_days: 0,
    with_plan: 0,
    plans: [],
  });
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState("");
  const [sort, setSort] = useState("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<InquiriesListResponse>("/inquiries", {
        page,
        per_page: 25,
        plan: plan || undefined,
        q: query || undefined,
        sort,
      });
      setRows(Array.isArray(res.data) ? res.data : []);
      setMeta(res.meta ?? null);
      if (res.summary) setSummary(res.summary);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan senarai pertanyaan.");
    } finally {
      setLoading(false);
    }
  }, [page, plan, query, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const blob = await platformStaffApi.downloadBlob("/inquiries/export", {
        plan: plan || undefined,
        q: query || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `pertanyaan-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      pushToast({ tone: "success", title: "Eksport CSV berjaya dimuat turun" });
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Gagal mengeksport CSV",
        description: (e as ApiError).message,
      });
    } finally {
      setExporting(false);
    }
  };

  const planOptions = useMemo(() => {
    const base = new Set<string>(["free", "starter", "grow", "pro", "elite"]);
    for (const p of summary.plans) base.add(p);
    return Array.from(base);
  }, [summary.plans]);

  const columns: DataTableColumn<InquiryRecord>[] = useMemo(
    () => [
      {
        key: "sender",
        header: "Pengirim",
        render: (r) => (
          <div className="min-w-0 max-w-[14rem]">
            <Link
              to={`/inquiries/${r.id}`}
              className="block truncate text-sm font-semibold text-emerald-300 hover:underline"
            >
              {r.name}
            </Link>
            <p className="truncate text-xs text-slate-400">{r.email}</p>
          </div>
        ),
      },
      {
        key: "business",
        header: "Perniagaan",
        hideOnMobile: true,
        render: (r) => (
          <span className="text-xs text-slate-200">{r.business || "—"}</span>
        ),
      },
      {
        key: "plan",
        header: "Pelan",
        render: (r) =>
          r.plan ? (
            <span className="inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-cyan-200 uppercase">
              {r.plan}
            </span>
          ) : (
            <span className="text-xs text-slate-500">—</span>
          ),
      },
      {
        key: "message",
        header: "Ringkasan Mesej",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (r) => (
          <p className="max-w-[18rem] truncate text-xs text-slate-300">{r.message}</p>
        ),
      },
      {
        key: "created",
        header: "Diterima",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (r) => (
          <span className="text-xs text-slate-400">{formatDateTime(r.created_at)}</span>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (r) => (
          <Link
            to={`/inquiries/${r.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-emerald-200"
          >
            <Eye size={13} aria-hidden="true" />
            <span>Butiran</span>
          </Link>
        ),
      },
    ],
    [],
  );

  const hasFilters = Boolean(query || plan || sort !== "newest");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            SOKONGAN &bull; PERTANYAAN
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Pertanyaan</h1>
          <p className="mt-1 text-sm text-slate-400">
            Semak pertanyaan borang hubungan pelanggan (paparan baca sahaja).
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
          {canExport ? (
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
            >
              <Download size={14} aria-hidden="true" />
              <span>{exporting ? "Mengeksport…" : "Eksport CSV"}</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricCard
          title="Jumlah Pertanyaan"
          value={summary.total}
          description="Semua rekod borang hubungan"
          icon={<MessageSquareText size={18} aria-hidden="true" />}
          tone="cyan"
        />
        <KpiMetricCard
          title="7 Hari Terkini"
          value={summary.last_7_days}
          description="Pertanyaan baharu diterima"
          icon={<Calendar size={18} aria-hidden="true" />}
          tone="emerald"
        />
        <KpiMetricCard
          title="Menyatakan Pelan"
          value={summary.with_plan}
          description="Pengirim memilih minat pelan"
          icon={<Tag size={18} aria-hidden="true" />}
          tone="slate"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-100">
        <Info size={15} className="mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
        <p className="leading-relaxed">
          Modul Pertanyaan adalah baca sahaja. Fungsi ubah status, arkib dan balasan e-mel terus
          belum disokong oleh backend semasa.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <label className="relative block min-w-0 lg:col-span-2">
            <span className="sr-only">Cari nama, e-mel, perniagaan atau mesej</span>
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, e-mel, perniagaan atau mesej…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Pelan</span>
            <select
              aria-label="Penapis Pelan"
              value={plan}
              onChange={(e) => {
                setPlan(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Pelan</option>
              {planOptions.map((p) => (
                <option key={p} value={p}>
                  {p.toUpperCase()}
                </option>
              ))}
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Susunan Pertanyaan</span>
            <select
              aria-label="Susunan Pertanyaan"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="newest">Susun: Terkini</option>
              <option value="oldest">Susun: Terlama</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>{meta?.total ?? rows.length} pertanyaan ditemui</span>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setQuery("");
                setPlan("");
                setSort("newest");
                setPage(1);
              }}
              className="cursor-pointer font-medium text-emerald-300 hover:text-emerald-200"
            >
              Set semula penapis
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState title="Gagal memuatkan pertanyaan" message={error} onRetry={() => void load()} />
      ) : loading && rows.length === 0 ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={hasFilters ? "Tiada pertanyaan sepadan" : "Belum ada pertanyaan"}
          description={
            hasFilters
              ? "Cuba ubah kata carian atau penapis pelan yang dipilih."
              : "Hantaran borang hubungan pelanggan akan dipaparkan di sini."
          }
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            caption="Senarai pertanyaan pelanggan"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            renderMobileCard={(r) => (
              <div className="space-y-2.5 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/inquiries/${r.id}`}
                      className="block truncate text-sm font-semibold text-emerald-300"
                    >
                      {r.name}
                    </Link>
                    <p className="truncate text-xs text-slate-400">{r.email}</p>
                  </div>
                  {r.plan ? (
                    <span className="shrink-0 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-200 uppercase">
                      {r.plan}
                    </span>
                  ) : null}
                </div>
                <p className="line-clamp-2 text-xs text-slate-300">{r.message}</p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>{formatDateTime(r.created_at)}</span>
                  <Link
                    to={`/inquiries/${r.id}`}
                    className="font-semibold text-emerald-300 hover:underline"
                  >
                    Butiran &rarr;
                  </Link>
                </div>
              </div>
            )}
          />
          <PaginationBar meta={meta} onPage={setPage} />
        </div>
      )}
    </div>
  );
}

export function InquiryDetailPage() {
  const { inquiryId } = useParams();
  const [data, setData] = useState<InquiryRecord | null>(null);
  const [activity, setActivity] = useState<InquiryActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!inquiryId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{
        data: InquiryRecord;
        recent_activity?: InquiryActivity[];
      }>(`/inquiries/${inquiryId}`);
      setData(res.data);
      setActivity(Array.isArray(res.recent_activity) ? res.recent_activity : []);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan butiran pertanyaan.");
    } finally {
      setLoading(false);
    }
  }, [inquiryId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <LoadingSkeleton variant="page" />;

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link
          to="/inquiries"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:underline"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Pertanyaan</span>
        </Link>
        <ErrorState title="Gagal memuatkan pertanyaan" message={error} onRetry={() => void load()} />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/inquiries"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Pertanyaan</span>
        </Link>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
              Butiran Pertanyaan
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-50">{data.name}</h1>
            <p className="mt-1 text-xs text-slate-400">{data.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-full border border-slate-400/25 bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
              Baca Sahaja
            </span>
            {data.plan ? (
              <span className="inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-cyan-200 uppercase">
                Pelan: {data.plan}
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
          <h2 className="text-sm font-semibold text-slate-100">Kandungan Penuh Pertanyaan</h2>
          <div className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-sm leading-relaxed text-slate-200">
            {data.message}
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <Info size={14} className="mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
            <p className="leading-relaxed">
              Pertanyaan ini adalah baca sahaja. Tiada fungsi tandakan dibaca, ubah status, arkib
              atau penghantaran balasan e-mel terus dalam backend semasa.
            </p>
          </div>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
            <h2 className="text-sm font-semibold text-slate-100">Maklumat Pengirim</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Mail size={14} className="mt-0.5 shrink-0 text-cyan-300" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-slate-500">E-mel</dt>
                  <dd className="break-all font-medium text-slate-100">{data.email}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 size={14} className="mt-0.5 shrink-0 text-emerald-300" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-slate-500">Perniagaan</dt>
                  <dd className="font-medium text-slate-100">{data.business || "—"}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Tag size={14} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-slate-500">Pelan Diminati</dt>
                  <dd className="font-mono font-medium text-slate-100 uppercase">
                    {data.plan || "—"}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar size={14} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />
                <div className="min-w-0">
                  <dt className="text-slate-500">Tarikh Diterima</dt>
                  <dd className="font-medium text-slate-100">
                    {formatDateTime(data.created_at)}
                  </dd>
                </div>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5">
            <h2 className="text-sm font-semibold text-slate-100">Sejarah Semakan</h2>
            {activity.length === 0 ? (
              <p className="mt-3 text-xs text-slate-400">Belum ada rekod semakan dicatat.</p>
            ) : (
              <ul className="mt-3 space-y-2.5 text-xs">
                {activity.map((act) => (
                  <li
                    key={act.id}
                    className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3"
                  >
                    <p className="font-medium text-slate-100">
                      {act.action === "inquiry.viewed" ? "Pertanyaan dilihat" : act.action}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {act.actor_name || act.actor_email || "Sistem"} &bull;{" "}
                      {formatDateTime(act.created_at ?? null)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
