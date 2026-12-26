// pragma: allowlist secret
import {
  Activity,
  CreditCard,
  Eye,
  Info,
  RefreshCw,
  Search,
  Webhook,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import {
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime, formatMoney } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type PaymentTxRow = {
  id: string;
  gateway: string;
  tenant_id: string | null;
  tenant_name?: string | null;
  tenant_slug?: string | null;
  plan_code?: string | null;
  event_type?: string | null;
  amount: string | null;
  currency: string | null;
  status: string;
  external_reference: string | null;
  source: string;
  created_at?: string | null;
  updated_at?: string | null;
};

function formatGateway(gateway: string): string {
  if (gateway === "paypal_live") return "PayPal Live";
  if (gateway === "paypal_sandbox") return "PayPal Sandbox";
  return gateway || "—";
}

function formatSource(source: string): string {
  if (source === "checkout_session") return "Sesi Checkout";
  if (source === "webhook_event") return "Acara Webhook";
  return source || "—";
}

function PaymentDetailDialog({
  item,
  onClose,
}: {
  item: PaymentTxRow | null;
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
      className="m-auto w-[min(94vw,32rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      {item ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                aria-hidden="true"
              >
                <CreditCard size={19} />
              </span>
              <div className="min-w-0">
                <h2 id={titleId} className="text-base font-semibold text-slate-50">
                  Butiran Rekod Pembayaran
                </h2>
                <p className="mt-0.5 truncate font-mono text-xs text-slate-400">{item.id}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup butiran pembayaran"
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-100"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 space-y-2.5 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Saluran Pembayaran</span>
              <span className="font-semibold text-slate-100">{formatGateway(item.gateway)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Sumber Rekod</span>
              <span className="font-medium text-cyan-200">{formatSource(item.source)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Status</span>
              <StatusBadge status={item.status} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Jumlah</span>
              <span className="font-semibold text-emerald-300">
                {item.amount ? formatMoney(item.amount, item.currency) : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Akaun Perniagaan</span>
              {item.tenant_id ? (
                <Link
                  to={`/tenants/${item.tenant_id}`}
                  onClick={onClose}
                  className="font-medium text-emerald-300 hover:underline"
                >
                  {item.tenant_name || item.tenant_id}
                </Link>
              ) : (
                <span className="text-slate-500">—</span>
              )}
            </div>
            {item.plan_code ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400">Pelan</span>
                <span className="font-mono uppercase text-slate-100">{item.plan_code}</span>
              </div>
            ) : null}
            {item.event_type ? (
              <div className="flex items-start justify-between gap-3">
                <span className="shrink-0 text-slate-400">Jenis Acara</span>
                <span className="break-all text-right font-mono text-[11px] text-slate-100">
                  {item.event_type}
                </span>
              </div>
            ) : null}
            <div className="flex items-start justify-between gap-3">
              <span className="shrink-0 text-slate-400">Rujukan Luaran</span>
              <span className="break-all text-right font-mono text-[11px] text-slate-200">
                {item.external_reference ?? "—"}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Tarikh Dicipta</span>
              <span className="text-slate-200">{formatDateTime(item.created_at ?? null)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-400">Kemas Kini Terakhir</span>
              <span className="text-slate-200">{formatDateTime(item.updated_at ?? null)}</span>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-100">
            <Info size={15} className="mt-0.5 shrink-0 text-amber-300" aria-hidden="true" />
            <p className="leading-relaxed">
              Rekod pembayaran adalah baca sahaja. Tiada tindakan bayar balik, batal atau cuba
              semula automatik disokong daripada panel ini.
            </p>
          </div>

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

export function PaymentsPage() {
  const [rows, setRows] = useState<PaymentTxRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [gateway, setGateway] = useState("");
  const [source, setSource] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<PaymentTxRow | null>(null);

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
      const res = await platformStaffApi.paginated<PaymentTxRow>("/payment-transactions", {
        per_page: 25,
        page,
        gateway: gateway || undefined,
        source: source || undefined,
        status: status || undefined,
        q: query || undefined,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan rekod pembayaran.");
    } finally {
      setLoading(false);
    }
  }, [page, gateway, source, status, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const pageCheckoutCount = useMemo(
    () => rows.filter((r) => r.source === "checkout_session").length,
    [rows],
  );
  const pageWebhookCount = useMemo(
    () => rows.filter((r) => r.source === "webhook_event").length,
    [rows],
  );

  const columns: DataTableColumn<PaymentTxRow>[] = useMemo(
    () => [
      {
        key: "gateway",
        header: "Saluran & Sumber",
        render: (t) => (
          <div>
            <p className="text-sm font-semibold text-slate-100">{formatGateway(t.gateway)}</p>
            <p className="text-[11px] text-slate-400">{formatSource(t.source)}</p>
          </div>
        ),
      },
      {
        key: "business",
        header: "Akaun Perniagaan",
        hideOnMobile: true,
        render: (t) =>
          t.tenant_id ? (
            <div className="min-w-0">
              <Link
                to={`/tenants/${t.tenant_id}`}
                className="block truncate text-xs font-medium text-emerald-300 hover:underline"
              >
                {t.tenant_name || "Lihat Akaun"}
              </Link>
              <p className="truncate font-mono text-[10px] text-slate-500">
                {t.tenant_slug || t.tenant_id.slice(0, 12)}
              </p>
            </div>
          ) : (
            <span className="text-xs text-slate-500">—</span>
          ),
      },
      {
        key: "amount",
        header: "Jumlah",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (t) => (
          <span className="text-xs font-medium text-slate-200">
            {t.amount ? formatMoney(t.amount, t.currency) : "—"}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (t) => <StatusBadge status={t.status} />,
      },
      {
        key: "reference",
        header: "Rujukan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (t) => (
          <div className="min-w-0 max-w-[14rem]">
            <p className="truncate font-mono text-xs text-slate-200">
              {t.external_reference ?? "—"}
            </p>
            <p className="truncate text-[10px] text-slate-500">
              {t.plan_code ? `Pelan: ${t.plan_code.toUpperCase()}` : t.event_type || formatDateTime(t.created_at ?? null)}
            </p>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (t) => (
          <button
            type="button"
            onClick={() => setViewing(t)}
            aria-label={`Lihat butiran ${t.external_reference || t.id}`}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-emerald-400/40 hover:text-emerald-200"
          >
            <Eye size={13} aria-hidden="true" />
            <span>Butiran</span>
          </button>
        ),
      },
    ],
    [],
  );

  const hasFilters = Boolean(query || gateway || source || status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
            KOMERSIAL &bull; PEMBAYARAN
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Pembayaran</h1>
          <p className="mt-1 text-sm text-slate-400">
            Pantau rekod pembayaran, sesi checkout dan acara webhook merentas semua saluran.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/35 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiMetricCard
          title="Jumlah Rekod"
          value={meta?.total ?? rows.length}
          description="Gabungan sesi checkout & webhook"
          icon={<CreditCard size={18} aria-hidden="true" />}
          tone="cyan"
        />
        <KpiMetricCard
          title="Sesi Checkout (Halaman Ini)"
          value={pageCheckoutCount}
          description="Daripada paparan semasa"
          icon={<Activity size={18} aria-hidden="true" />}
          tone="emerald"
        />
        <KpiMetricCard
          title="Acara Webhook (Halaman Ini)"
          value={pageWebhookCount}
          description="Daripada paparan semasa"
          icon={<Webhook size={18} aria-hidden="true" />}
          tone="slate"
        />
      </div>

      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative block min-w-0 lg:col-span-2">
            <span className="sr-only">Cari rujukan, ID atau Akaun Perniagaan</span>
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari rujukan, ID atau Akaun Perniagaan…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Saluran</span>
            <select
              aria-label="Penapis Saluran"
              value={gateway}
              onChange={(e) => {
                setGateway(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Saluran</option>
              <option value="paypal_live">PayPal Live</option>
              <option value="paypal_sandbox">PayPal Sandbox</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Sumber</span>
            <select
              aria-label="Penapis Sumber"
              value={source}
              onChange={(e) => {
                setSource(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Sumber</option>
              <option value="checkout_session">Sesi Checkout</option>
              <option value="webhook_event">Acara Webhook</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Pembayaran</span>
            <select
              aria-label="Penapis Status Pembayaran"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="processed">Processed</option>
              <option value="failed">Failed</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            {meta?.total ?? rows.length} rekod ditemui &bull; Paparan baca sahaja (tiada bayar balik /
            batal automatik)
          </span>
          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setQuery("");
                setGateway("");
                setSource("");
                setStatus("");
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
        <ErrorState
          title="Gagal memuatkan rekod pembayaran"
          message={error}
          onRetry={() => void load()}
        />
      ) : loading && rows.length === 0 ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Tiada rekod pembayaran"
          description={
            hasFilters
              ? "Tiada transaksi sepadan dengan penapis yang dipilih."
              : "Rekod sesi checkout dan webhook akan dipaparkan di sini apabila pelanggan membuat langganan."
          }
        />
      ) : (
        <div className="space-y-4">
          <DataTable
            caption="Senarai rekod pembayaran"
            columns={columns}
            rows={rows}
            rowKey={(t) => `${t.source}-${t.id}`}
            renderMobileCard={(t) => (
              <div className="space-y-2.5 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-50">
                      {formatGateway(t.gateway)}
                    </p>
                    <p className="text-[11px] text-slate-400">{formatSource(t.source)}</p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
                <div className="text-xs text-slate-300">
                  {t.tenant_id ? (
                    <Link
                      to={`/tenants/${t.tenant_id}`}
                      className="font-medium text-emerald-300 hover:underline"
                    >
                      {t.tenant_name || t.tenant_slug || t.tenant_id}
                    </Link>
                  ) : (
                    <span className="text-slate-500">Tiada Akaun Perniagaan dipautkan</span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="truncate font-mono text-[11px] text-slate-400">
                    {t.external_reference ?? t.id.slice(0, 12)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewing(t)}
                    className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs font-medium text-emerald-300"
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Butiran</span>
                  </button>
                </div>
              </div>
            )}
          />
          <PaginationBar meta={meta} onPage={setPage} />
        </div>
      )}

      <PaymentDetailDialog item={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
