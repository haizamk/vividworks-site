// pragma: allowlist secret
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  Globe,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { OverviewTrendChart, type TrendPoint } from "@/components/charts/OverviewTrendChart";
import {
  AccessDeniedState,
  ActionMenu,
  DataTable,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type PendingAction = {
  key: string;
  label: string;
  count: number;
  href: string;
  action_label: string;
  tone: "amber" | "rose" | "cyan" | "emerald";
};

type RecentCustomer = {
  id: string;
  name: string;
  email: string;
  account_status: string;
  email_verified: boolean;
  created_at: string | null;
  business_account: {
    id: string;
    name: string;
    status: string;
  } | null;
  business_accounts_count: number | null;
  websites_count: number | null;
  published_websites_count: number | null;
  draft_websites_count: number | null;
};

type OverviewPayload = {
  period_days: 7 | 14 | 30;
  generated_at: string;
  permissions: {
    users: boolean;
    tenants: boolean;
    projects: boolean;
  };
  customers: {
    total: number;
    active: number;
    inactive: number;
    unverified_email: number;
    new_in_period: number;
    series: TrendPoint[];
  } | null;
  business_accounts: {
    total: number;
    active: number;
    suspended: number;
    closed: number;
  } | null;
  websites: {
    total: number;
    published: number;
    draft: number;
    failed_generation: number;
    new_in_period: number;
    series: TrendPoint[];
  } | null;
  pending_actions: PendingAction[];
  recent_customers: RecentCustomer[];
};

const PERIOD_OPTIONS: Array<7 | 14 | 30> = [7, 14, 30];

function getInitials(name: string | undefined | null, email: string): string {
  const source = (name ?? "").trim() || email.split("@")[0] || "PL";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((part / total) * 100);
}

function PendingToneClasses(tone: PendingAction["tone"]): { icon: string; badge: string } {
  if (tone === "rose") {
    return {
      icon: "border-rose-500/30 bg-rose-500/15 text-rose-300",
      badge: "text-rose-200",
    };
  }
  if (tone === "amber") {
    return {
      icon: "border-amber-500/30 bg-amber-500/15 text-amber-300",
      badge: "text-amber-200",
    };
  }
  if (tone === "cyan") {
    return {
      icon: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
      badge: "text-cyan-200",
    };
  }
  return {
    icon: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    badge: "text-emerald-200",
  };
}

export function OverviewPage() {
  const { me } = usePlatformStaffAuth();
  const [days, setDays] = useState<7 | 14 | 30>(30);
  const [chartTab, setChartTab] = useState<"customers" | "websites">("customers");
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async (selectedDays: 7 | 14 | 30) => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{ data: OverviewPayload }>("/overview", {
        days: selectedDays,
      });
      setData(res.data);
      if (res.data.customers === null && res.data.websites !== null) {
        setChartTab("websites");
      }
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan ringkasan admin.");
    } finally {
      setLoading(false);
    }
  }, []);

  const staffId = me?.staff.id ?? null;

  useEffect(() => {
    if (!staffId) return;
    void loadOverview(days);
  }, [staffId, days, loadOverview]);

  const totalPending = useMemo(
    () => (data?.pending_actions ?? []).reduce((sum, item) => sum + item.count, 0),
    [data],
  );

  const recentColumns: DataTableColumn<RecentCustomer>[] = useMemo(() => {
    const cols: DataTableColumn<RecentCustomer>[] = [
      {
        key: "customer",
        header: "Pelanggan",
        render: (row) => (
          <Link to={`/users/${row.id}`} className="group flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-xs font-bold text-emerald-200">
              {getInitials(row.name, row.email)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-100 group-hover:text-emerald-300">
                {row.name || "Tanpa Nama"}
              </span>
              <span className="block truncate text-xs text-slate-400">{row.email}</span>
            </span>
          </Link>
        ),
      },
    ];

    if (data?.permissions.tenants) {
      cols.push({
        key: "business_account",
        header: "Akaun Perniagaan",
        hideOnMobile: true,
        render: (row) =>
          row.business_account ? (
            <Link
              to={`/tenants/${row.business_account.id}`}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 hover:underline"
            >
              {row.business_account.name}
            </Link>
          ) : (
            <span className="text-xs text-slate-500">—</span>
          ),
      });
    }

    if (data?.permissions.projects) {
      cols.push({
        key: "websites",
        header: "Laman Web",
        render: (row) => {
          const total = row.websites_count ?? 0;
          const pub = row.published_websites_count ?? 0;
          const draft = row.draft_websites_count ?? 0;
          if (total === 0) {
            return <span className="text-xs text-slate-500">0 laman</span>;
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              {pub > 0 ? (
                <StatusBadge
                  status="published"
                  category="publication"
                  size="sm"
                  label={`${pub} Diterbitkan`}
                />
              ) : null}
              {draft > 0 ? (
                <StatusBadge
                  status="draft"
                  category="publication"
                  size="sm"
                  label={`${draft} Draf`}
                />
              ) : null}
            </div>
          );
        },
      });
    }

    cols.push(
      {
        key: "account_status",
        header: "Status Akaun",
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={row.account_status} category="account" size="sm" />
            {!row.email_verified ? (
              <StatusBadge status="pending" size="sm" label="Belum Disahkan" />
            ) : null}
          </div>
        ),
      },
      {
        key: "created_at",
        header: "Tarikh Daftar",
        hideOnMobile: true,
        render: (row) => (
          <span className="vw-tabular-nums whitespace-nowrap text-xs text-slate-400">
            {formatDateTime(row.created_at)}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (row) => (
          <ActionMenu
            triggerLabel={`Tindakan untuk ${row.name || row.email}`}
            items={[
              {
                id: "view-customer",
                label: "Lihat Butiran Pelanggan",
                icon: <Eye size={14} />,
                to: `/users/${row.id}`,
              },
              {
                id: "view-business",
                label: "Lihat Akaun Perniagaan",
                icon: <Building2 size={14} />,
                to: row.business_account ? `/tenants/${row.business_account.id}` : undefined,
                hidden: !data?.permissions.tenants || !row.business_account,
              },
              {
                id: "view-websites",
                label: "Lihat Laman Web",
                icon: <Globe size={14} />,
                to: row.business_account
                  ? `/projects?tenantId=${row.business_account.id}`
                  : "/projects",
                hidden: !data?.permissions.projects,
              },
            ]}
          />
        ),
      },
    );

    return cols;
  }, [data?.permissions.projects, data?.permissions.tenants]);

  if (loading && !data) {
    return <LoadingSkeleton variant="page" label="Memuatkan Ringkasan Admin…" />;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">Ringkasan Admin</h1>
          <p className="mt-1 text-sm text-slate-400">
            Pantau pelanggan, Akaun Perniagaan dan status Laman Web GOSME.
          </p>
        </div>
        <ErrorState message={error} onRetry={() => void loadOverview(days)} />
      </div>
    );
  }

  const hasAnySection = Boolean(
    data && (data.permissions.users || data.permissions.tenants || data.permissions.projects),
  );

  if (!hasAnySection) {
    return (
      <AccessDeniedState
        title="Tiada Akses Ringkasan Pelanggan"
        message="You do not have access to this section. Peranan anda tidak mempunyai kebenaran untuk melihat data pelanggan, Akaun Perniagaan atau Laman Web."
        showHomeLink={false}
      />
    );
  }

  const customers = data?.customers ?? null;
  const businessAccounts = data?.business_accounts ?? null;
  const websites = data?.websites ?? null;
  const pendingActions = data?.pending_actions ?? [];

  const activeSeries =
    chartTab === "websites" && websites ? websites.series : customers?.series ?? [];
  const activeSeriesLabel =
    chartTab === "websites" ? "Laman Web Baharu" : "Pelanggan Baharu";

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.1em] text-emerald-300/90 uppercase">
            Pusat Kawalan Pelanggan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">
            Ringkasan Admin
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Pantau pelanggan, Akaun Perniagaan dan status Laman Web GOSME.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Penapis tempoh"
            className="inline-flex rounded-xl border border-slate-400/20 bg-[#0B1324] p-1"
          >
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setDays(opt)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  days === opt
                    ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/35"
                    : "text-slate-400 hover:text-slate-100"
                }`}
              >
                {opt} Hari
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadOverview(days)}
            disabled={loading}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-emerald-500/40 hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>Muat Semula</span>
          </button>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => void loadOverview(days)} /> : null}

      {/* 4 Primary KPI Cards (Strictly Customers, Business Accounts & Websites — NO Revenue/Billing) */}
      <section aria-label="Metrik Utama" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {customers ? (
          <KpiMetricCard
            title="Jumlah Pelanggan"
            value={customers.total}
            description={`${customers.active} aktif · ${customers.inactive} tidak aktif`}
            icon={<Users size={20} />}
            tone="emerald"
            to="/users"
            linkLabel="Urus Pelanggan"
          />
        ) : null}

        {customers ? (
          <KpiMetricCard
            title="Pelanggan Baharu"
            value={customers.new_in_period}
            description={`Dalam ${data?.period_days ?? days} hari terkini`}
            icon={<UserPlus size={20} />}
            tone="cyan"
            to="/users"
            linkLabel="Lihat Senarai"
          />
        ) : null}

        {websites ? (
          <KpiMetricCard
            title="Jumlah Laman Web"
            value={websites.total}
            description={`${websites.published} diterbitkan · ${websites.draft} draf`}
            icon={<Globe size={20} />}
            tone="cyan"
            to="/projects"
            linkLabel="Urus Laman Web"
          />
        ) : null}

        <KpiMetricCard
          title="Perlu Tindakan Admin"
          value={totalPending}
          description={
            totalPending > 0
              ? `${pendingActions.length} kategori semakan aktif`
              : "Tiada tindakan tertunggak"
          }
          icon={totalPending > 0 ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
          tone={totalPending > 0 ? "amber" : "emerald"}
        />
      </section>

      {/* Growth Chart + Status Breakdown + Pending Actions */}
      <section className="grid gap-5 xl:grid-cols-12">
        {/* Growth Trend Chart */}
        {customers || websites ? (
          <div className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.75)] xl:col-span-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-50">Pertumbuhan Terkini</h2>
                <p className="text-xs text-slate-400">
                  Data harian sebenar ({data?.period_days ?? days} hari terakhir)
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-400/20 bg-[#0B1324] p-0.5">
                {customers ? (
                  <button
                    type="button"
                    onClick={() => setChartTab("customers")}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      chartTab === "customers"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    Pelanggan
                  </button>
                ) : null}
                {websites ? (
                  <button
                    type="button"
                    onClick={() => setChartTab("websites")}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      chartTab === "websites"
                        ? "bg-cyan-500/20 text-cyan-200"
                        : "text-slate-400 hover:text-slate-100"
                    }`}
                  >
                    Laman Web
                  </button>
                ) : null}
              </div>
            </div>
            <OverviewTrendChart
              points={activeSeries}
              tone={chartTab === "websites" ? "cyan" : "emerald"}
              seriesLabel={activeSeriesLabel}
            />
          </div>
        ) : null}

        {/* Status Breakdown (Distinct: Account vs Website vs Business Account) */}
        <div className="flex min-w-0 flex-col gap-4 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.75)] xl:col-span-4">
          <h2 className="text-sm font-semibold text-slate-50">Status Pelanggan &amp; Laman Web</h2>

          {customers ? (
            <div className="space-y-2.5 rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Status Akaun Pelanggan</span>
                <span className="vw-tabular-nums text-slate-400">{customers.total} jumlah</span>
              </div>
              <div className="space-y-2 text-xs">
                <StatusBarRow
                  label="Aktif"
                  count={customers.active}
                  total={customers.total}
                  barClass="bg-emerald-400"
                />
                <StatusBarRow
                  label="Belum Sahkan E-mel"
                  count={customers.unverified_email}
                  total={customers.total}
                  barClass="bg-amber-400"
                />
                <StatusBarRow
                  label="Tidak Aktif / Digantung"
                  count={customers.inactive}
                  total={customers.total}
                  barClass="bg-rose-400"
                />
              </div>
            </div>
          ) : null}

          {websites ? (
            <div className="space-y-2.5 rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Status Penerbitan Laman Web</span>
                <span className="vw-tabular-nums text-slate-400">{websites.total} jumlah</span>
              </div>
              <div className="space-y-2 text-xs">
                <StatusBarRow
                  label="Diterbitkan"
                  count={websites.published}
                  total={websites.total}
                  barClass="bg-emerald-400"
                />
                <StatusBarRow
                  label="Draf (Belum Diterbitkan)"
                  count={websites.draft}
                  total={websites.total}
                  barClass="bg-cyan-400"
                />
                <StatusBarRow
                  label="Penjanaan Gagal"
                  count={websites.failed_generation}
                  total={websites.total}
                  barClass="bg-rose-400"
                />
              </div>
            </div>
          ) : null}

          {businessAccounts ? (
            <Link
              to="/tenants"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] px-3.5 py-2.5 text-xs transition-colors hover:border-cyan-400/40"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-200">
                <Building2 size={14} className="text-cyan-300" aria-hidden="true" />
                <span>Akaun Perniagaan</span>
              </span>
              <span className="vw-tabular-nums text-slate-300">
                {businessAccounts.active} aktif · {businessAccounts.suspended} digantung
              </span>
            </Link>
          ) : null}
        </div>

        {/* Perlu Tindakan Admin */}
        <div className="flex min-w-0 flex-col rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.75)] xl:col-span-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-50">Perlu Tindakan Admin</h2>
            {totalPending > 0 ? (
              <span className="vw-tabular-nums rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {totalPending}
              </span>
            ) : null}
          </div>

          {pendingActions.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-8 text-center">
              <CheckCircle2 size={24} className="text-emerald-400" aria-hidden="true" />
              <p className="mt-2.5 text-xs font-semibold text-emerald-200">
                Tiada tindakan tertunggak
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Semua rekod pelanggan &amp; laman web berada dalam keadaan baik.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {pendingActions.map((item) => {
                const styles = PendingToneClasses(item.tone);
                return (
                  <li key={item.key}>
                    <Link
                      to={item.href}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-3 transition-colors hover:border-emerald-500/35 hover:bg-[#132038]"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`grid size-8 shrink-0 place-items-center rounded-lg border text-xs font-bold vw-tabular-nums ${styles.icon}`}
                        >
                          {item.count}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs leading-snug font-medium text-slate-100">
                            {item.label}
                          </span>
                          <span className={`mt-0.5 block text-[11px] ${styles.badge}`}>
                            {item.action_label} →
                          </span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Pelanggan Terkini Table */}
      {data?.permissions.users ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-50">Pelanggan Terkini</h2>
              <p className="text-xs text-slate-400">
                Pendaftaran pelanggan paling terkini dengan status akaun dan laman web berasingan.
              </p>
            </div>
            <Link
              to="/users"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:text-emerald-200"
            >
              <span>Lihat Semua Pelanggan</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <DataTable
            columns={recentColumns}
            rows={data.recent_customers}
            rowKey={(row) => row.id}
            caption="Senarai pelanggan terkini GOSME"
            emptyTitle="Belum ada pelanggan berdaftar"
            emptyDescription="Pendaftaran pelanggan baharu akan dipaparkan di sini secara automatik."
            renderMobileCard={(row) => (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Link to={`/users/${row.id}`} className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-100">
                      {row.name || "Tanpa Nama"}
                    </p>
                    <p className="truncate text-xs text-slate-400">{row.email}</p>
                  </Link>
                  <StatusBadge status={row.account_status} category="account" size="sm" />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  {data.permissions.tenants && row.business_account ? (
                    <Link
                      to={`/tenants/${row.business_account.id}`}
                      className="text-cyan-300 hover:underline"
                    >
                      {row.business_account.name}
                    </Link>
                  ) : null}
                  {data.permissions.projects && row.websites_count !== null ? (
                    <span className="text-slate-400">
                      {row.websites_count} laman ({row.published_websites_count ?? 0} terbit,{" "}
                      {row.draft_websites_count ?? 0} draf)
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center justify-between border-t border-slate-400/10 pt-2.5 text-xs">
                  <span className="text-slate-500">{formatDateTime(row.created_at)}</span>
                  <Link
                    to={`/users/${row.id}`}
                    className="font-semibold text-emerald-300 hover:text-emerald-200"
                  >
                    Lihat Butiran →
                  </Link>
                </div>
              </div>
            )}
          />
        </section>
      ) : null}
    </div>
  );
}

function StatusBarRow({
  label,
  count,
  total,
  barClass,
}: {
  label: string;
  count: number;
  total: number;
  barClass: string;
}) {
  const percent = pct(count, total);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-slate-300">{label}</span>
        <span className="vw-tabular-nums font-medium text-slate-100">
          {count} <span className="text-slate-500">({percent}%)</span>
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${barClass}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
