// pragma: allowlist secret
import { useEffect, useState } from "react";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { formatMoney } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type Tx = {
  id: string;
  gateway: string;
  tenant_id: string | null;
  amount: string | null;
  currency: string | null;
  status: string;
  external_reference: string | null;
  source: string;
  occurred_at?: string | null;
};

export function PaymentsPage() {
  const [rows, setRows] = useState<Tx[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [gateway, setGateway] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void platformStaffApi
      .paginated<Tx>("/payment-transactions", {
        per_page: 25,
        page,
        gateway: gateway || undefined,
        status: status || undefined,
      })
      .then((r) => {
        setRows(r.data);
        setMeta(r.meta);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, gateway, status]);

  return (
    <div>
      <div className="mb-6">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Transaksi &amp; Invois</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Pembayaran</h1>
        <p className="mt-1 text-sm text-[#52525B]">Rekod pembayaran pelanggan merentas semua saluran.</p>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Gateway"
          value={gateway}
          onChange={(e) => {
            setGateway(e.target.value);
            setPage(1);
          }}
        />
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No transactions match filters.</EmptyState> : null}
      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-lg border bg-white shadow-sm">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left">
                <tr>
                  <th className="px-3 py-2">Gateway</th>
                  <th className="px-3 py-2">Tenant</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Reference</th>
                  <th className="px-3 py-2">Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={`${t.source}-${t.id}`} className="border-t">
                    <td className="px-3 py-2">{t.gateway}</td>
                    <td className="px-3 py-2 font-mono text-xs">{t.tenant_id ?? "—"}</td>
                    <td className="px-3 py-2">{formatMoney(t.amount, t.currency)}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{t.external_reference ?? "—"}</td>
                    <td className="px-3 py-2">{t.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar meta={meta} onPage={setPage} />
        </>
      ) : null}
    </div>
  );
}