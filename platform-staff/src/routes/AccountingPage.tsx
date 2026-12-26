// pragma: allowlist secret
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Info,
  Receipt,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  type DataTableColumn,
} from "@/components/ui";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type Period = "daily" | "weekly" | "monthly" | "yearly" | "all";

type SeriesPoint = {
  label: string;
  total: number;
};

type AccountingTransaction = {
  id: string;
  tenant_id: string;
  tenant_name?: string | null;
  plan_code: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
};

type AccountingPayload = {
  period: Period;
  summary: {
    gross_revenue: number;
    currency: string;
    paid_transactions: number;
    pending_amount?: number;
    pending_transactions?: number;
    failed_transactions?: number;
    total_transactions: number;
  };
  series: SeriesPoint[];
  transactions: AccountingTransaction[];
};

const PERIOD_LABELS: Array<{ id: Period; label: string }> = [
  { id: "daily", label: "Harian" },
  { id: "weekly", label: "Mingguan" },
  { id: "monthly", label: "Bulanan" },
  { id: "yearly", label: "Tahunan" },
  { id: "all", label: "Semua Masa" },
];

export function AccountingPage() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [data, setData] = useState<AccountingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await platformStaffApi.get<AccountingPayload>("/accounting/summary", { period });
      setData(json);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan laporan akaunting.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxBar = useMemo(() => {
    const values = data?.series.map((s) => s.total) ?? [0];
    return Math.max(100, ...values);
  }, [data]);

  const hasChartData = useMemo(
    () => (data?.series ?? []).some((s) => s.total > 0),
    [data],
  );

  function exportCsv() {
    if (!data || data.transactions.length === 0) return;
    const header = ["ID", "Akaun Perniagaan", "Pelan", "Jumlah", "Mata Wang", "Status", "Tarikh"];
    const rows = data.transactions.map((t) => [
      t.id,
      t.tenant_name || t.tenant_id || "-",
      t.plan_code,
      Number(t.amount).toFixed(2),
      t.currency,
      t.status,
      t.created_at,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gosme-akaunting-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns: DataTableColumn<AccountingTransaction>[] = useMemo(
    () => [
      {
        key: "id",
        header: "ID Transaksi",
        render: (tx) => (
          <span className="font-mono text-xs text-slate-200">
            {tx.id.length > 14 ? `${tx.id.slice(0, 14)}…` : tx.id}
          </span>
        ),
      },
      {
        key: "business",
        header: "Akaun Perniagaan",
        hideOnMobile: true,
        render: (tx) =>
          tx.tenant_id ? (
            <Link
              to={`/tenants/${tx.tenant_id}`}
              className="text-xs font-medium text-emerald-300 hover:underline"
            >
              {tx.tenant_name || tx.tenant_id.slice(0, 12)}
            </Link>
          ) : (
            <span className="text-xs text-slate-500">—</span>
          ),
      },
      {
        key: "plan",
        header: "Pelan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (tx) => (
          <span className="font-mono text-xs uppercase text-slate-300">{tx.plan_code}</span>
        ),
      },
      {
        key: "amount",
        header: "Jumlah",
        render: (tx) => (
          <span className="text-sm font-semibold text-emerald-300">
            {tx.currency || "MYR"} {Number(tx.amount).toFixed(2)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (tx) => <StatusBadge status={tx.status} />,
      },
      {
        key: "date",
        header: "Tarikh",
        hideOnMobile: true,
        render: (tx) => (
          <span className="font-mono text-xs text-slate-400">
            {tx.created_at ? tx.created_at.slice(0, 10) : "—"}
          </span>
        ),
      },
    ],
    [],
  );

  const currency = data?.summary.currency ?? "MYR";
  const grossRevenue = Number(data?.summary.gross_revenue ?? 0);
  const pendingAmount = Number(data?.summary.pending_amount ?? 0);
  const pendingCount = Number(data?.summary.pending_transactions ?? 0);
  const failedCount = Number(data?.summary.failed_transactions ?? 0);
  const paidCount = Number(data?.summary.paid_transactions ?? 0);
  const totalCount = Number(data?.summary.total_transactions ?? 0);
  const periodLabel = PERIOD_LABELS.find((p) => p.id === period)?.label ?? "Bulanan";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            KOMERSIAL &bull; AKAUNTING
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Akaunting</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ringkasan kewangan, hasil kasar dan rekod transaksi berbayar sebenar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/35 hover:bg-slate-800/80 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>Muat Semula</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!data || data.transactions.length === 0}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download size={14} aria-hidden="true" />
            <span>Eksport CSV</span>
          </button>
        </div>
      </div>

      <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-400/15 bg-[#101B2E] p-1">
        {PERIOD_LABELS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPeriod(item.id)}
            aria-pressed={period === item.id}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              period === item.id
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5 hover:text-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorState
          title="Gagal memuatkan laporan akaunting"
          message={error}
          onRetry={() => void load()}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiMetricCard
              title="Hasil Kasar"
              value={`${currency === "MYR" ? "RM" : currency} ${grossRevenue.toFixed(2)}`}
              description={`Tempoh: ${periodLabel}`}
              icon={<Wallet size={18} aria-hidden="true" />}
              tone="emerald"
            />
            <KpiMetricCard
              title="Transaksi Berbayar"
              value={paidCount}
              description="Completed / Paid / Succeeded"
              icon={<CheckCircle2 size={18} aria-hidden="true" />}
              tone="cyan"
            />
            <KpiMetricCard
              title="Jumlah Tertunggak"
              value={`${currency === "MYR" ? "RM" : currency} ${pendingAmount.toFixed(2)}`}
              description={`${pendingCount} transaksi menunggu`}
              icon={<Clock size={18} aria-hidden="true" />}
              tone="amber"
            />
            <KpiMetricCard
              title="Jumlah Rekod"
              value={totalCount}
              description={
                failedCount > 0 ? `${failedCount} gagal / batal / pulangan` : "Tiada rekod gagal"
              }
              icon={
                failedCount > 0 ? (
                  <AlertCircle size={18} aria-hidden="true" />
                ) : (
                  <Receipt size={18} aria-hidden="true" />
                )
              }
              tone={failedCount > 0 ? "rose" : "slate"}
            />
          </div>

          <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Graf Jualan ({periodLabel})
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  Berdasarkan transaksi berbayar sebenar dalam tempoh terpilih.
                </p>
              </div>
              <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 font-mono text-[11px] text-slate-300">
                Maks: RM {maxBar.toFixed(2)}
              </span>
            </div>

            {loading ? (
              <div className="mt-6">
                <LoadingSkeleton variant="cards" rows={2} />
              </div>
            ) : !hasChartData ? (
              <div className="mt-5">
                <EmptyState
                  title="Tiada data jualan berbayar"
                  description="Belum ada transaksi berbayar direkodkan bagi tempoh ini."
                />
              </div>
            ) : (
              <div className="mt-6 overflow-x-auto pb-2">
                <div className="flex h-52 min-w-[26rem] items-end gap-2">
                  {(data?.series ?? []).map((point) => {
                    const heightPct =
                      point.total > 0 ? Math.max(6, Math.round((point.total / maxBar) * 100)) : 2;
                    return (
                      <div
                        key={point.label}
                        className="group flex flex-1 flex-col items-center gap-2"
                      >
                        <div className="flex h-40 w-full items-end">
                          <div
                            title={`${point.label}: RM ${point.total.toFixed(2)}`}
                            className={`w-full rounded-t-md transition-all ${
                              point.total > 0
                                ? "bg-gradient-to-t from-emerald-600 to-cyan-400 group-hover:from-emerald-400 group-hover:to-cyan-300"
                                : "bg-slate-700/40"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="truncate font-mono text-[10px] text-slate-400">
                          {point.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {loading && !data ? (
            <LoadingSkeleton variant="table" rows={4} />
          ) : (data?.transactions ?? []).length === 0 ? (
            <EmptyState
              title="Tiada transaksi untuk tempoh ini"
              description="Tiada rekod transaksi kewangan ditemui dalam tempoh yang dipilih."
            />
          ) : (
            <DataTable
              caption="Senarai transaksi kewangan"
              columns={columns}
              rows={data?.transactions ?? []}
              rowKey={(tx) => tx.id}
              renderMobileCard={(tx) => (
                <div className="space-y-2 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-100">
                      {tx.id.length > 14 ? `${tx.id.slice(0, 14)}…` : tx.id}
                    </span>
                    <StatusBadge status={tx.status} />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {tx.tenant_id ? (
                      <Link
                        to={`/tenants/${tx.tenant_id}`}
                        className="truncate font-medium text-emerald-300 hover:underline"
                      >
                        {tx.tenant_name || tx.tenant_id.slice(0, 12)}
                      </Link>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                    <span className="font-semibold text-emerald-300">
                      {tx.currency || "MYR"} {Number(tx.amount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="uppercase">{tx.plan_code}</span>
                    <span className="font-mono">{tx.created_at?.slice(0, 10) || "—"}</span>
                  </div>
                </div>
              )}
            />
          )}

          <div className="flex items-start gap-2.5 rounded-2xl border border-slate-400/15 bg-[#101B2E]/70 p-4 text-xs text-slate-400">
            <Info size={15} className="mt-0.5 shrink-0 text-cyan-300" aria-hidden="true" />
            <p className="leading-relaxed">
              Semua angka dijana terus daripada jadual <code className="text-slate-200">billing_payments</code>{" "}
              backend; tiada pengiraan semula atau pengubahsuaian rekod kewangan di frontend.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
