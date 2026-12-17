// pragma: allowlist secret
import { useCallback, useEffect, useState } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { JsonDiagnostic } from "@/components/data-display/JsonDiagnostic";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/feedback/PageState";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";

type SubscriptionRow = {
  id: string;
  plan_code: string;
  status: string;
  payment_provider: string | null;
  provider_subscription_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string | null;
};

type CheckoutRow = {
  id: string;
  tenant_id: string;
  plan_code: string;
  status: string;
  payment_provider: string;
  provider_subscription_id: string | null;
  expires_at: string | null;
  completed_at: string | null;
  created_at: string | null;
};

type WebhookRow = {
  id: string;
  payment_provider: string;
  provider_event_id: string;
  event_type: string;
  processing_status: string;
  payload_summary: unknown;
  processed_at: string | null;
  created_at: string | null;
};

export function BillingPage() {
  const { me } = usePlatformStaffAuth();
  const canAdjust = hasPermission(me, "subscriptions.manage");
  const canSandbox = hasPermission(me, "billing.catalog.sandbox.write");
  const canLive = hasPermission(me, "billing.catalog.live.write");
  const canReplay = hasPermission(me, "billing.webhooks.replay");
  const readCheckout = hasPermission(me, "payment_transactions.view");
  const readWebhooks = hasPermission(me, "billing.webhooks.view");
  const canViewSubs = hasPermission(me, "subscriptions.view");

  return (
    <div>
      <PageHeader title="Billing & Subscriptions" />
      <OperationalWarnings />
      {canViewSubs ? <SubscriptionsSection canAdjust={canAdjust} /> : null}
      {readCheckout ? <CheckoutSessionsPanel /> : null}
      {readWebhooks ? <WebhookPanel canReplay={canReplay} /> : null}
      {canSandbox ? <CatalogPanel mode="sandbox" /> : null}
      {canLive ? <CatalogPanel mode="live" /> : null}
    </div>
  );
}

function OperationalWarnings() {
  return (
    <div className="mb-6 space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
      <p>
        <strong>end_active</strong> ends the local subscription row only. It does <strong>not</strong> cancel PayPal
        billing.
      </p>
      <p>
        Webhook replay may return <code>processed</code> even when activation had no business effect (missing checkout
        session).
      </p>
      <p>Live/sandbox catalog updates change local <code>billing_catalog_prices</code> only — not PayPal Live pricing.</p>
    </div>
  );
}

function SubscriptionsSection({ canAdjust }: { canAdjust: boolean }) {
  const [tenantId, setTenantId] = useState("");
  const [rows, setRows] = useState<SubscriptionRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!tenantId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<SubscriptionRow>(`/tenants/${tenantId}/subscriptions`, {
        per_page: 10,
        page,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [tenantId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="mb-8 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="text-lg font-medium text-slate-900">Tenant subscriptions</h2>
      <label className="mt-3 block text-sm text-slate-600">
        Tenant ID
        <input
          className="mt-1 w-full max-w-md rounded-md border px-3 py-2"
          placeholder="UUID"
          value={tenantId}
          onChange={(e) => {
            setTenantId(e.target.value);
            setPage(1);
          }}
        />
      </label>
      {!tenantId ? (
        <EmptyState>Enter a tenant ID to load subscription rows.</EmptyState>
      ) : (
        <>
          {loading ? <LoadingState label="Loading subscriptions…" /> : null}
          {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
          {notice ? <p className="mt-2 text-sm text-green-800">{notice}</p> : null}
          {!loading && !error && rows.length === 0 ? <EmptyState>No subscriptions for this tenant.</EmptyState> : null}
          {rows.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Plan</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Provider</th>
                    <th className="px-3 py-2">Starts</th>
                    <th className="px-3 py-2">Ends</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id} className="border-t">
                      <td className="px-3 py-2 font-mono text-xs">{s.plan_code}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="px-3 py-2 text-xs">{s.payment_provider ?? "—"}</td>
                      <td className="px-3 py-2">{formatDateTime(s.starts_at)}</td>
                      <td className="px-3 py-2">{formatDateTime(s.ends_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <PaginationBar meta={meta} onPage={setPage} />
            </div>
          ) : null}
          {canAdjust && tenantId ? (
            <button
              type="button"
              className="mt-4 rounded-md bg-slate-900 px-3 py-2 text-sm text-white disabled:opacity-50"
              onClick={() => {
                if (window.confirm("End active subscription locally (no PayPal cancel)?")) {
                  void platformStaffApi
                    .post(`/tenants/${tenantId}/subscriptions/adjust`, {
                      operation: "end_active",
                      reason: "Platform staff console UI",
                    })
                    .then(() => {
                      setNotice("Local subscription row ended (end_active).");
                      void load();
                    })
                    .catch((e: ApiError) => setError(e.message));
                }
              }}
            >
              end_active (local only)
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}

function CheckoutSessionsPanel() {
  const [rows, setRows] = useState<CheckoutRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [tenantFilter, setTenantFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await platformStaffApi.paginated<CheckoutRow>("/billing/checkout-sessions", {
          per_page: 10,
          page,
          status: status || undefined,
          tenant_id: tenantFilter || undefined,
        });
        setRows(res.data);
        setMeta(res.meta);
      } catch (e) {
        setError((e as ApiError).message);
      } finally {
        setLoading(false);
      }
    })();
  }, [page, status, tenantFilter]);

  return (
    <section className="mb-8 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="text-lg font-medium">Checkout sessions</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Filter status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        />
        <input
          className="rounded-md border px-2 py-1 text-sm"
          placeholder="Tenant ID"
          value={tenantFilter}
          onChange={(e) => {
            setTenantFilter(e.target.value);
            setPage(1);
          }}
        />
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error && rows.length === 0 ? <EmptyState>No checkout sessions match filters.</EmptyState> : null}
      {rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Plan</th>
                <th className="px-3 py-2">Tenant</th>
                <th className="px-3 py-2">Provider</th>
                <th className="px-3 py-2">Created</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{r.plan_code}</td>
                  <td className="px-3 py-2 font-mono text-xs">{r.tenant_id}</td>
                  <td className="px-3 py-2">{r.payment_provider}</td>
                  <td className="px-3 py-2">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <PaginationBar meta={meta} onPage={setPage} />
          <JsonDiagnostic label="Raw checkout rows" value={rows} />
        </div>
      ) : null}
    </section>
  );
}

function WebhookPanel({ canReplay }: { canReplay: boolean }) {
  const [rows, setRows] = useState<WebhookRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [replayMsg, setReplayMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await platformStaffApi.paginated<WebhookRow>("/billing/webhook-events", {
        per_page: 10,
        page,
        status: status || undefined,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="mb-8 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="text-lg font-medium">Webhook events</h2>
      <input
        className="mt-2 rounded-md border px-2 py-1 text-sm"
        placeholder="Filter processing status"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {replayMsg ? <p className="mt-2 text-sm text-slate-800">{replayMsg}</p> : null}
      {rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-3 py-2">Type</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Provider</th>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id} className="border-t">
                  <td className="px-3 py-2 font-mono text-xs">{e.event_type}</td>
                  <td className="px-3 py-2">
                    <StatusBadge status={e.processing_status} />
                  </td>
                  <td className="px-3 py-2">{e.payment_provider}</td>
                  <td className="px-3 py-2">{formatDateTime(e.created_at)}</td>
                  <td className="px-3 py-2 text-right">
                    {canReplay ? (
                      <button
                        type="button"
                        className="text-blue-700 hover:underline"
                        onClick={() => {
                          if (window.confirm("Replay this stored webhook event? Outcome may be processed without activation.")) {
                            void platformStaffApi
                              .post<{ data: { outcome?: string } }>(`/billing/webhook-events/${e.id}/replay`)
                              .then((r) => {
                                setReplayMsg(`Replay result: ${JSON.stringify(r.data)}`);
                                void load();
                              })
                              .catch((err: ApiError) => setError(err.message));
                          }
                        }}
                      >
                        Replay
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <PaginationBar meta={meta} onPage={setPage} />
        </div>
      ) : (
        !loading && !error ? <EmptyState>No webhook events.</EmptyState> : null
      )}
    </section>
  );
}

function CatalogPanel({ mode }: { mode: "sandbox" | "live" }) {
  const [amount, setAmount] = useState("9.00");
  const [currency, setCurrency] = useState(mode === "sandbox" ? "USD" : "MYR");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const path =
    mode === "sandbox" ? "/billing/sandbox-catalog/grow-monthly" : "/billing/live-catalog/grow-monthly";

  return (
    <section className="mb-8 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="text-lg font-medium">{mode === "sandbox" ? "Sandbox" : "Live"} catalog (local DB)</h2>
      <p className="mt-1 text-xs text-slate-600">Upsert grow-monthly price in database only.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input className="rounded-md border px-2 py-1" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <input
          className="rounded-md border px-2 py-1"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          maxLength={3}
        />
        <button
          type="button"
          disabled={busy}
          className="rounded-md bg-slate-900 px-3 py-1 text-white disabled:opacity-50"
          onClick={() => {
            setBusy(true);
            setError(null);
            void platformStaffApi
              .put<{ data: Record<string, unknown> }>(path, { amount, currency })
              .then((r) => setResult(r.data))
              .catch((e: ApiError) => setError(e.message))
              .finally(() => setBusy(false));
          }}
        >
          Upsert grow monthly
        </button>
      </div>
      {error ? <ErrorState message={error} /> : null}
      {result ? (
        <dl className="mt-3 grid gap-2 rounded border bg-slate-50 p-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-500">Plan</dt>
            <dd className="font-mono">{String(result.plan_code ?? "—")}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Amount</dt>
            <dd>{String(result.amount ?? "—")}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Currency</dt>
            <dd>{String(result.currency ?? "—")}</dd>
          </div>
        </dl>
      ) : null}
      {result ? <JsonDiagnostic label="Raw catalog response" value={result} /> : null}
    </section>
  );
}