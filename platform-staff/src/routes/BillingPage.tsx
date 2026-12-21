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
  const canViewCatalog = canViewSubs;
  const canEditCatalog = canSandbox || canLive;

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">Langganan &amp; Katalog</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#051303]">Harga Pelan</h1>
      </div>
      {canViewCatalog ? (
        <PlanCatalogSection canEditSandbox={canSandbox} canEditLive={canLive} canEdit={canEditCatalog} />
      ) : null}
      {canViewSubs ? <SubscriptionsSection canAdjust={canAdjust} /> : null}
      {readCheckout ? <CheckoutSessionsPanel /> : null}
      {readWebhooks ? <WebhookPanel canReplay={canReplay} /> : null}
      <OperationalWarnings />
    </div>
  );
}

function OperationalWarnings() {
  return (
    <div className="space-y-1.5 border border-[#E8EAE8] bg-[#F9F9F8] p-4 text-xs text-[#52525B]">
      <p className="font-mono text-[10px] font-semibold tracking-wider text-[#051303] uppercase">
        Nota Operasi
      </p>
      <p>
        • Perubahan katalog harga akan disegerakkan ke pangkalan data dan digunakan oleh halaman harga GOSME.
      </p>
      <p>
        • Penamatan langganan tempatan (<code>end_active</code>) tidak membatalkan bil berulang di PayPal secara automatik.
      </p>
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

type PlanCatalogPriceKey = "monthly" | "yearly" | "two_years" | "three_years";

type PlanCatalogRow = {
  plan_code: string;
  display_name: string;
  currency: string;
  prices: Record<PlanCatalogPriceKey, string | null>;
};

const PRICE_COLUMNS: { key: PlanCatalogPriceKey; label: string }[] = [
  { key: "monthly", label: "1 bulan (RM)" },
  { key: "yearly", label: "1 tahun (RM)" },
  { key: "two_years", label: "2 tahun (RM)" },
  { key: "three_years", label: "3 tahun (RM)" },
];

function emptyDraft(row: PlanCatalogRow): PlanCatalogRow {
  return {
    ...row,
    prices: {
      monthly: row.prices.monthly ?? "",
      yearly: row.prices.yearly ?? "",
      two_years: row.prices.two_years ?? "",
      three_years: row.prices.three_years ?? "",
    },
  };
}

function PlanCatalogSection({
  canEditSandbox,
  canEditLive,
  canEdit,
}: {
  canEditSandbox: boolean;
  canEditLive: boolean;
  canEdit: boolean;
}) {
  const defaultMode: "live" | "sandbox" = canEditLive || !canEditSandbox ? "live" : "sandbox";
  const [mode, setMode] = useState<"live" | "sandbox">(defaultMode);
  const [rows, setRows] = useState<PlanCatalogRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, PlanCatalogRow>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const canEditMode = mode === "sandbox" ? canEditSandbox : canEditLive;

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    void platformStaffApi
      .get<{ data: PlanCatalogRow[] }>(`/billing/catalog/plans?catalog=${mode}`)
      .then((r) => {
        setRows(r.data);
        const next: Record<string, PlanCatalogRow> = {};
        for (const row of r.data) {
          next[row.plan_code] = emptyDraft(row);
        }
        setDrafts(next);
      })
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false));
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="mb-8 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="text-lg font-medium">Katalog pelan & harga (pentadbir)</h2>
      <p className="mt-1 text-xs text-slate-600">
        Simpan nama pelan dan harga dalam <strong>RM (MYR)</strong> untuk Starter, Grow dan Pro (1 bulan, 1 tahun, 2 tahun, 3 tahun).
        Halaman pemasaran <code>/pricing</code> memuat API <code>/api/public/marketing-pricing</code> (katalog Live). Elite tidak disenaraikan — custom per projek.
      </p>
      <div className="mt-3 flex gap-2">
        {canEditLive || !canEditSandbox ? (
          <button
            type="button"
            className={`rounded-md px-3 py-1 text-sm ${mode === "live" ? "bg-slate-900 text-white" : "border"}`}
            onClick={() => setMode("live")}
          >
            Live (prod)
          </button>
        ) : null}
        {canEditSandbox ? (
          <button
            type="button"
            className={`rounded-md px-3 py-1 text-sm ${mode === "sandbox" ? "bg-slate-900 text-white" : "border"}`}
            onClick={() => setMode("sandbox")}
          >
            Sandbox
          </button>
        ) : null}
      </div>
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} /> : null}
      {savedMsg ? <p className="mt-2 text-sm text-green-800">{savedMsg}</p> : null}
      {!loading && !error && rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                <th className="px-3 py-2">Kod</th>
                <th className="px-3 py-2">Nama pelan</th>
                {PRICE_COLUMNS.map((c) => (
                  <th key={c.key} className="px-3 py-2 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const draft = drafts[row.plan_code] ?? emptyDraft(row);
                return (
                  <tr key={row.plan_code} className="border-t align-top">
                    <td className="px-3 py-2 font-mono text-xs">{row.plan_code}</td>
                    <td className="px-3 py-2">
                      <input
                        className="w-full min-w-[8rem] rounded-md border px-2 py-1"
                        value={draft.display_name}
                        disabled={!canEditMode}
                        onChange={(e) =>
                          setDrafts((d) => ({
                            ...d,
                            [row.plan_code]: { ...draft, display_name: e.target.value },
                          }))
                        }
                      />
                    </td>
                    {PRICE_COLUMNS.map((c) => (
                      <td key={c.key} className="px-3 py-2">
                        <input
                          className="w-24 rounded-md border px-2 py-1"
                          inputMode="decimal"
                          placeholder="—"
                          disabled={!canEditMode}
                          value={draft.prices[c.key] ?? ""}
                          onChange={(e) =>
                            setDrafts((d) => ({
                              ...d,
                              [row.plan_code]: {
                                ...draft,
                                prices: { ...draft.prices, [c.key]: e.target.value },
                              },
                            }))
                          }
                        />
                      </td>
                    ))}
                    <td className="px-3 py-2 text-right">
                      {canEditMode ? (
                        <button
                          type="button"
                          disabled={saving === row.plan_code}
                          className="text-blue-700 hover:underline disabled:opacity-50"
                          onClick={() => {
                            setSaving(row.plan_code);
                            setSavedMsg(null);
                            const body = {
                              display_name: draft.display_name,
                              currency: "MYR",
                              prices: {
                                monthly: draft.prices.monthly || null,
                                yearly: draft.prices.yearly || null,
                                two_years: draft.prices.two_years || null,
                                three_years: draft.prices.three_years || null,
                              },
                            };
                            void platformStaffApi
                              .put<{ data: PlanCatalogRow }>(
                                `/billing/catalog/plans/${row.plan_code}?catalog=${mode}`,
                                body,
                              )
                              .then(() => {
                                setSavedMsg(`Disimpan: ${row.plan_code} (${mode})`);
                                void load();
                              })
                              .catch((e: ApiError) => setError(e.message))
                              .finally(() => setSaving(null));
                          }}
                        >
                          {saving === row.plan_code ? "Menyimpan…" : "Simpan"}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">Lihat sahaja</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
      {!canEdit ? (
        <p className="mt-2 text-xs text-slate-500">Anda tidak mempunyai kebenaran sunting katalog.</p>
      ) : null}
    </section>
  );
}