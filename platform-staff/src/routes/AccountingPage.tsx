import { Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { readSession } from "@/lib/platformStaffSession";

type Period = "daily" | "weekly" | "monthly" | "yearly" | "all";

type SeriesPoint = {
  label: string;
  total: number;
};

type Transaction = {
  id: string;
  tenant_id: string;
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
    total_transactions: number;
  };
  series: SeriesPoint[];
  transactions: Transaction[];
};

const PERIOD_LABELS: Array<{ id: Period; label: string }> = [
  { id: "daily", label: "Harian" },
  { id: "weekly", label: "Mingguan" },
  { id: "monthly", label: "Bulanan" },
  { id: "yearly", label: "Tahunan" },
  { id: "all", label: "All-Time" },
];

export function AccountingPage() {
  const [period, setPeriod] = useState<Period>("monthly");
  const [data, setData] = useState<AccountingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const token = readSession()?.token ?? "";
    void fetch(`/api/platform/admin/accounting/summary?period=${period}`, {
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Gagal memuatkan laporan akaunting.");
        return (await res.json()) as AccountingPayload;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Ralat memuatkan data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const maxBar = useMemo(() => {
    const values = data?.series.map((s) => s.total) ?? [0];
    return Math.max(100, ...values);
  }, [data]);

  function exportCsv() {
    if (!data) return;
    const header = ["ID", "Tenant", "Pelan", "Jumlah", "Mata Wang", "Status", "Tarikh"];
    const rows = data.transactions.map((t) => [
      t.id,
      t.tenant_id,
      t.plan_code,
      t.amount.toFixed(2),
      t.currency,
      t.status,
      t.created_at,
    ]);
    const csv = [header, ...rows].map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gosme-akaunting-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Kewangan &amp; Jualan</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Akaunting</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#E8EAE8] bg-white p-0.5">
            {PERIOD_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`cursor-pointer px-3 py-1.5 text-xs font-medium transition-colors ${
                  period === item.id
                    ? "bg-[#051303] text-white"
                    : "text-[#52525B] hover:text-[#051303]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!data || data.transactions.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E8EAE8] bg-white px-3.5 py-2 text-xs font-medium text-[#051303] hover:bg-[#F9F9F8] disabled:opacity-50"
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {error ? (
        <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Hasil Kasar</p>
          <p className="mt-2 text-2xl font-semibold text-[#0F6B54]">
            RM {(data?.summary.gross_revenue ?? 0).toFixed(2)}
          </p>
        </div>
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Transaksi Berbayar</p>
          <p className="mt-2 text-2xl font-semibold text-[#051303]">{data?.summary.paid_transactions ?? 0}</p>
        </div>
        <div className="border border-[#E8EAE8] bg-white p-5">
          <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">Jumlah Rekod</p>
          <p className="mt-2 text-2xl font-semibold text-[#051303]">{data?.summary.total_transactions ?? 0}</p>
        </div>
      </div>

      <div className="border border-[#E8EAE8] bg-white p-6">
        <p className="font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
          Graf Jualan ({PERIOD_LABELS.find((p) => p.id === period)?.label})
        </p>
        {loading ? (
          <p className="py-16 text-center text-sm text-[#52525B]">Memuatkan graf jualan…</p>
        ) : (
          <div className="mt-6 flex h-52 items-end gap-2">
            {(data?.series ?? []).map((point) => {
              const heightPct = Math.max(4, Math.round((point.total / maxBar) * 100));
              return (
                <div key={point.label} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-40 w-full items-end">
                    <div
                      title={`${point.label}: RM ${point.total.toFixed(2)}`}
                      className="w-full bg-[#0F6B54]/85 transition-all hover:bg-[#0F6B54]"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="truncate font-mono text-[10px] text-[#52525B]">{point.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="overflow-x-auto border border-[#E8EAE8] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E8EAE8] bg-[#F9F9F8] font-mono text-[10px] tracking-wider text-[#52525B] uppercase">
            <tr>
              <th className="px-4 py-3">ID Transaksi</th>
              <th className="px-4 py-3">Pelan</th>
              <th className="px-4 py-3">Jumlah</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tarikh</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8EAE8]">
            {(data?.transactions ?? []).length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[#52525B]">
                  Tiada transaksi direkodkan untuk tempoh ini.
                </td>
              </tr>
            ) : (
              (data?.transactions ?? []).map((tx) => (
                <tr key={tx.id} className="hover:bg-[#F9F9F8]/70">
                  <td className="px-4 py-3 font-mono text-xs text-[#051303]">{tx.id.slice(0, 12)}…</td>
                  <td className="px-4 py-3 uppercase font-mono text-xs">{tx.plan_code}</td>
                  <td className="px-4 py-3 font-medium">
                    {tx.currency} {tx.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-[#E8EAE8] px-2.5 py-0.5 text-[11px] font-medium">
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#52525B]">{tx.created_at.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
