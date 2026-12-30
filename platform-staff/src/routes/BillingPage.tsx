// pragma: allowlist secret
import {
  AlertTriangle,
  ArrowUpDown,
  Building2,
  CreditCard,
  Eye,
  Info,
  Layers,
  RefreshCw,
  RotateCcw,
  Save,
  Webhook,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { PaginationBar } from "@/components/data-display/PaginationBar";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  StatusBadge,
  useToast,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/platformStaffPermissions";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";
import { ChangePlanDialog, formatPlanBadgeLabel, planBadgeClassName } from "./ChangePlanDialog";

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
  tenant_name?: string | null;
  tenant_slug?: string | null;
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

type BusinessOption = {
  id: string;
  name: string;
  slug: string;
  status: string;
};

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

function formatProvider(provider: string | null | undefined): string {
  if (!provider) return "—";
  if (provider === "paypal_live") return "PayPal Live";
  if (provider === "paypal_sandbox") return "PayPal Sandbox";
  if (provider === "manual_admin") return "Manual Admin";
  return provider;
}

export function BillingPage() {
  const { me } = usePlatformStaffAuth();
  const canAdjust = hasPermission(me, "subscriptions.manage");
  const canSandbox = hasPermission(me, "billing.catalog.sandbox.write");
  const canLive = hasPermission(me, "billing.catalog.live.write");
  const canReplay = hasPermission(me, "billing.webhooks.replay");
  const readCheckout = hasPermission(me, "payment_transactions.view");
  const readWebhooks = hasPermission(me, "billing.webhooks.view");
  const canViewSubs = hasPermission(me, "subscriptions.view");
  const canViewBusinesses = hasPermission(me, "tenants.view");
  const canEditCatalog = canSandbox || canLive;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.14em] text-emerald-300 uppercase">
          KOMERSIAL &bull; HARGA PELAN
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Harga Pelan</h1>
        <p className="mt-1 text-sm text-slate-400">
          Urus katalog harga pelan, langganan Akaun Perniagaan, sesi checkout dan acara webhook.
        </p>
      </div>

      {canViewSubs ? (
        <PlanCatalogSection
          canEditSandbox={canSandbox}
          canEditLive={canLive}
          canEdit={canEditCatalog}
        />
      ) : null}

      {canViewSubs ? (
        <SubscriptionsSection canAdjust={canAdjust} canViewBusinesses={canViewBusinesses} />
      ) : null}

      {readCheckout ? <CheckoutSessionsPanel /> : null}

      {readWebhooks ? <WebhookPanel canReplay={canReplay} /> : null}

      <OperationalWarnings />
    </div>
  );
}

function OperationalWarnings() {
  return (
    <div className="space-y-2 rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-xs text-amber-100">
      <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
        <AlertTriangle size={14} aria-hidden="true" />
        <span>Nota Operasi &amp; Impak Harga</span>
      </div>
      <p className="leading-relaxed">
        &bull; Perubahan katalog harga Live disegerakkan ke halaman harga awam{" "}
        <code className="rounded bg-black/25 px-1 py-0.5 text-amber-50">/pricing</code> (
        <code className="rounded bg-black/25 px-1 py-0.5 text-amber-50">
          /api/public/marketing-pricing
        </code>
        ) dan <strong>tidak mengubah langganan aktif pelanggan secara senyap</strong>.
      </p>
      <p className="leading-relaxed">
        &bull; Penamatan langganan tempatan (
        <code className="rounded bg-black/25 px-1 py-0.5 text-amber-50">end_active</code>) hanya
        menutup rekod dalam pangkalan data GOSME dan tidak membatalkan bil berulang di PayPal secara
        automatik.
      </p>
    </div>
  );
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
  const { pushToast } = useToast();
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
      .catch((e: ApiError) => setError(e.message || "Gagal memuatkan katalog pelan."))
      .finally(() => setLoading(false));
  }, [mode]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = (row: PlanCatalogRow) => {
    const draft = drafts[row.plan_code] ?? emptyDraft(row);
    setSaving(row.plan_code);
    setSavedMsg(null);
    setError(null);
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
      .put<{ data: PlanCatalogRow }>(`/billing/catalog/plans/${row.plan_code}?catalog=${mode}`, body)
      .then(() => {
        const message = `Katalog ${row.plan_code.toUpperCase()} (${mode}) berjaya disimpan.`;
        setSavedMsg(message);
        pushToast({ tone: "success", title: message });
        void load();
      })
      .catch((e: ApiError) => {
        setError(e.message);
        pushToast({ tone: "error", title: "Gagal menyimpan katalog", description: e.message });
      })
      .finally(() => setSaving(null));
  };

  return (
    <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
            aria-hidden="true"
          >
            <Layers size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              Katalog pelan &amp; harga
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-400">
              Simpan nama pelan dan harga dalam <strong className="text-slate-200">RM (MYR)</strong>{" "}
              untuk Starter, Grow dan Pro (1 bulan, 1 tahun, 2 tahun, 3 tahun). Pelan Elite adalah
              tersuai per projek.
            </p>
          </div>
        </div>

        <div className="inline-flex shrink-0 gap-1 rounded-xl border border-slate-400/15 bg-[#0B1324] p-1">
          {canEditLive || !canEditSandbox ? (
            <button
              type="button"
              aria-pressed={mode === "live"}
              onClick={() => setMode("live")}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "live"
                  ? "bg-emerald-500 text-slate-950"
                  : "text-slate-300 hover:bg-white/5 hover:text-slate-50"
              }`}
            >
              Live (prod)
            </button>
          ) : null}
          {canEditSandbox ? (
            <button
              type="button"
              aria-pressed={mode === "sandbox"}
              onClick={() => setMode("sandbox")}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === "sandbox"
                  ? "bg-cyan-500 text-slate-950"
                  : "text-slate-300 hover:bg-white/5 hover:text-slate-50"
              }`}
            >
              Sandbox
            </button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-cyan-500/20 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-100">
        <Info size={14} className="mt-0.5 shrink-0 text-cyan-300" aria-hidden="true" />
        <span>
          Mengemas kini harga katalog hanya terpakai kepada pendaftaran / pembaharuan baharu dan
          tidak mengubah langganan aktif sedia ada secara automatik.
        </span>
      </div>

      {savedMsg ? (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200"
        >
          {savedMsg}
        </div>
      ) : null}

      {loading ? (
        <div className="mt-4">
          <LoadingSkeleton variant="table" rows={3} />
        </div>
      ) : error ? (
        <div className="mt-4">
          <ErrorState title="Gagal memuatkan katalog" message={error} onRetry={load} />
        </div>
      ) : rows.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-400/15 bg-[#0B1324]">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-slate-400/15 bg-[#0E182B] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Nama Pelan</th>
                {PRICE_COLUMNS.map((c) => (
                  <th key={c.key} className="px-3 py-3 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-400/10">
              {rows.map((row) => {
                const draft = drafts[row.plan_code] ?? emptyDraft(row);
                return (
                  <tr key={row.plan_code} className="align-middle hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-cyan-300 uppercase">
                      {row.plan_code}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        aria-label={`Nama pelan ${row.plan_code}`}
                        className="h-9 w-full min-w-[8rem] rounded-lg border border-slate-400/20 bg-[#101B2E] px-2.5 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none disabled:opacity-60"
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
                      <td key={c.key} className="px-3 py-3">
                        <input
                          aria-label={`${row.plan_code} ${c.label}`}
                          className="h-9 w-24 rounded-lg border border-slate-400/20 bg-[#101B2E] px-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-emerald-400/60 focus:outline-none disabled:opacity-60"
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
                    <td className="px-4 py-3 text-right">
                      {canEditMode ? (
                        <button
                          type="button"
                          disabled={saving === row.plan_code}
                          onClick={() => handleSave(row)}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-500 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
                        >
                          <Save size={13} aria-hidden="true" />
                          <span>{saving === row.plan_code ? "Menyimpan…" : "Simpan"}</span>
                        </button>
                      ) : (
                        <span className="inline-flex rounded-full border border-slate-400/20 px-2.5 py-0.5 text-[11px] text-slate-400">
                          Lihat sahaja
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState title="Tiada rekod pelan" description="Katalog pelan masih kosong." />
        </div>
      )}

      {!canEdit ? (
        <p className="mt-3 text-xs text-slate-400">
          Peranan anda mempunyai akses lihat sahaja bagi katalog pelan &amp; harga.
        </p>
      ) : null}
    </section>
  );
}

function SubscriptionsSection({
  canAdjust,
  canViewBusinesses,
}: {
  canAdjust: boolean;
  canViewBusinesses: boolean;
}) {
  const { pushToast } = useToast();
  const [businesses, setBusinesses] = useState<BusinessOption[]>([]);
  const [businessId, setBusinessId] = useState("");
  const [rows, setRows] = useState<SubscriptionRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [changePlanOpen, setChangePlanOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    if (!canViewBusinesses) return;
    void platformStaffApi
      .paginated<BusinessOption>("/tenants", { per_page: 100 })
      .then((res) => setBusinesses(res.data))
      .catch(() => {
        // Keep manual UUID fallback if business list fails
      });
  }, [canViewBusinesses]);

  const load = useCallback(async () => {
    if (!businessId.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<SubscriptionRow>(
        `/tenants/${businessId.trim()}/subscriptions`,
        { per_page: 10, page },
      );
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [businessId, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleEndActive = async () => {
    if (!businessId.trim()) return;
    setEnding(true);
    setError(null);
    try {
      await platformStaffApi.post(`/tenants/${businessId.trim()}/subscriptions/adjust`, {
        operation: "end_active",
        reason: "Platform staff console UI",
      });
      pushToast({
        tone: "success",
        title: "Langganan tempatan ditamatkan (end_active)",
        description: "Sila semak pembatalan bil berulang di PayPal secara berasingan jika perlu.",
      });
      setConfirmEndOpen(false);
      await load();
    } catch (e) {
      const apiErr = e as ApiError;
      setError(apiErr.message);
      pushToast({
        tone: "error",
        title: "Gagal menamatkan langganan",
        description: apiErr.message,
      });
    } finally {
      setEnding(false);
    }
  };

  const activeSubscription = useMemo(
    () => rows.find((s) => s.status === "active") ?? null,
    [rows],
  );
  const selectedBusiness = useMemo(
    () => businesses.find((b) => b.id === businessId.trim()) ?? null,
    [businessId, businesses],
  );

  const columns: DataTableColumn<SubscriptionRow>[] = useMemo(
    () => [
      {
        key: "plan",
        header: "Pelan",
        render: (s) => (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${planBadgeClassName(s.plan_code)}`}
          >
            {formatPlanBadgeLabel(s.plan_code)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (s) => <StatusBadge status={s.status} />,
      },
      {
        key: "provider",
        header: "Penyedia",
        hideOnMobile: true,
        render: (s) => <span className="text-xs text-slate-200">{formatProvider(s.payment_provider)}</span>,
      },
      {
        key: "starts",
        header: "Mula",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (s) => <span className="text-xs text-slate-300">{formatDateTime(s.starts_at)}</span>,
      },
      {
        key: "ends",
        header: "Tamat",
        hideOnMobile: true,
        render: (s) => <span className="text-xs text-slate-300">{formatDateTime(s.ends_at)}</span>,
      },
    ],
    [],
  );

  return (
    <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
            aria-hidden="true"
          >
            <Building2 size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-50">
              Langganan Akaun Perniagaan
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Semak sejarah langganan bagi Akaun Perniagaan yang dipilih.
            </p>
          </div>
        </div>
        {canAdjust && businessId.trim() ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setChangePlanOpen(true)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <ArrowUpDown size={14} aria-hidden="true" />
              <span>Naik / Turun Taraf Pelan</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmEndOpen(true)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
            >
              <span>Tamatkan Langganan (end_active (local only))</span>
            </button>
          </div>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {businesses.length > 0 ? (
          <label className="block min-w-0">
            <span className="mb-1.5 block text-xs font-medium text-slate-300">
              Pilih Akaun Perniagaan
            </span>
            <select
              aria-label="Pilih Akaun Perniagaan"
              value={businessId}
              onChange={(e) => {
                setBusinessId(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">-- Pilih Akaun Perniagaan --</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.slug})
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="block min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-slate-300">
            ID Akaun Perniagaan (UUID)
          </span>
          <input
            aria-label="ID Akaun Perniagaan"
            className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 font-mono text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            placeholder="Masukkan UUID Akaun Perniagaan…"
            value={businessId}
            onChange={(e) => {
              setBusinessId(e.target.value);
              setPage(1);
            }}
          />
        </label>
      </div>

      <div className="mt-4">
        {!businessId.trim() ? (
          <EmptyState
            title="Pilih Akaun Perniagaan"
            description="Pilih daripada senarai atau masukkan ID Akaun Perniagaan untuk memuatkan rekod langganan."
          />
        ) : loading ? (
          <LoadingSkeleton variant="table" rows={3} />
        ) : error ? (
          <ErrorState
            title="Gagal memuatkan langganan"
            message={error}
            onRetry={() => void load()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Tiada rekod langganan"
            description="Akaun Perniagaan ini belum mempunyai sebarang rekod langganan."
          />
        ) : (
          <div className="space-y-3">
            <DataTable
              caption="Senarai langganan Akaun Perniagaan"
              columns={columns}
              rows={rows}
              rowKey={(s) => s.id}
            />
            <PaginationBar meta={meta} onPage={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmEndOpen}
        title="Tamatkan Langganan Tempatan"
        description="Tindakan ini (end_active) hanya menamatkan rekod langganan aktif dalam pangkalan data GOSME dan TIDAK membatalkan bil berulang di PayPal. Teruskan?"
        confirmLabel="Ya, Tamatkan Tempatan"
        tone="danger"
        loading={ending}
        onCancel={() => {
          if (!ending) setConfirmEndOpen(false);
        }}
        onConfirm={() => void handleEndActive()}
      />

      <ChangePlanDialog
        open={changePlanOpen && Boolean(businessId.trim())}
        tenantId={businessId.trim()}
        businessName={selectedBusiness?.name ?? businessId.trim()}
        businessSlug={selectedBusiness?.slug}
        currentPlanCode={activeSubscription?.plan_code}
        currentProvider={activeSubscription?.payment_provider}
        onClose={() => setChangePlanOpen(false)}
        onSuccess={() => {
          setChangePlanOpen(false);
          void load();
        }}
      />
    </section>
  );
}

function CheckoutSessionsPanel() {
  const [rows, setRows] = useState<CheckoutRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [businessFilter, setBusinessFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<CheckoutRow>("/billing/checkout-sessions", {
        per_page: 10,
        page,
        status: status || undefined,
        tenant_id: businessFilter.trim() || undefined,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [page, status, businessFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns: DataTableColumn<CheckoutRow>[] = useMemo(
    () => [
      {
        key: "status",
        header: "Status",
        render: (r) => <StatusBadge status={r.status} />,
      },
      {
        key: "plan",
        header: "Pelan",
        render: (r) => (
          <span className="font-mono text-xs font-semibold text-cyan-300 uppercase">
            {r.plan_code}
          </span>
        ),
      },
      {
        key: "business",
        header: "Akaun Perniagaan",
        hideOnMobile: true,
        render: (r) => (
          <Link
            to={`/tenants/${r.tenant_id}`}
            className="text-xs font-medium text-emerald-300 hover:underline"
          >
            {r.tenant_name || r.tenant_slug || r.tenant_id.slice(0, 12)}
          </Link>
        ),
      },
      {
        key: "provider",
        header: "Penyedia",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (r) => <span className="text-xs text-slate-300">{formatProvider(r.payment_provider)}</span>,
      },
      {
        key: "created",
        header: "Dicipta",
        hideOnMobile: true,
        render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.created_at)}</span>,
      },
    ],
    [],
  );

  return (
    <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-300"
            aria-hidden="true"
          >
            <CreditCard size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-50">Sesi Checkout Pembayaran</h2>
            <p className="mt-1 text-xs text-slate-400">
              Senarai sesi checkout yang dimulakan oleh pelanggan (baca sahaja).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <select
          aria-label="Penapis status checkout"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
        >
          <option value="">Semua Status</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <input
          aria-label="Tapis ID Akaun Perniagaan"
          className="h-10 w-full max-w-xs rounded-xl border border-slate-400/20 bg-[#0B1324] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
          placeholder="Tapis ID Akaun Perniagaan…"
          value={businessFilter}
          onChange={(e) => {
            setBusinessFilter(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <LoadingSkeleton variant="table" rows={3} />
        ) : error ? (
          <ErrorState title="Gagal memuatkan sesi checkout" message={error} onRetry={() => void load()} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Tiada sesi checkout"
            description="Tiada sesi checkout sepadan dengan penapis yang dipilih."
          />
        ) : (
          <div className="space-y-3">
            <DataTable
              caption="Senarai sesi checkout"
              columns={columns}
              rows={rows}
              rowKey={(r) => r.id}
            />
            <PaginationBar meta={meta} onPage={setPage} />
          </div>
        )}
      </div>
    </section>
  );
}

function WebhookSummaryDialog({
  event,
  onClose,
}: {
  event: WebhookRow | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (event) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") dialog.showModal();
        else dialog.setAttribute("open", "");
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      dialog.returnValue = "";
    }
  }, [event]);

  const entries = useMemo(() => {
    if (!event?.payload_summary || typeof event.payload_summary !== "object") return [];
    return Object.entries(event.payload_summary as Record<string, unknown>);
  }, [event]);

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
      className="m-auto w-[min(94vw,30rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      {event ? (
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-base font-semibold text-slate-50">
                Ringkasan Acara Webhook
              </h2>
              <p className="mt-0.5 break-all font-mono text-xs text-cyan-300">{event.event_type}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup ringkasan webhook"
              className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-slate-100"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 space-y-2 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">ID Acara Penyedia</span>
              <span className="break-all font-mono text-slate-200">{event.provider_event_id}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Penyedia</span>
              <span className="text-slate-200">{formatProvider(event.payment_provider)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Status</span>
              <StatusBadge status={event.processing_status} />
            </div>
            {entries.map(([key, val]) => (
              <div key={key} className="flex items-start justify-between gap-3 border-t border-slate-400/10 pt-2">
                <span className="text-slate-400">{key}</span>
                <span className="break-all text-right font-mono text-slate-200">
                  {typeof val === "object" ? JSON.stringify(val) : String(val ?? "—")}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl border border-slate-400/25 bg-[#0B1324] px-4 text-xs font-semibold text-slate-200 hover:bg-slate-800/80"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}

function WebhookPanel({ canReplay }: { canReplay: boolean }) {
  const { pushToast } = useToast();
  const [rows, setRows] = useState<WebhookRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState<WebhookRow | null>(null);
  const [replayTarget, setReplayTarget] = useState<WebhookRow | null>(null);
  const [replaying, setReplaying] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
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

  const handleConfirmReplay = async () => {
    if (!replayTarget) return;
    setReplaying(true);
    try {
      const r = await platformStaffApi.post<{ data: { outcome?: string } }>(
        `/billing/webhook-events/${replayTarget.id}/replay`,
      );
      pushToast({
        tone: "success",
        title: "Acara webhook diproses semula",
        description: `Keputusan: ${r.data?.outcome ?? "selesai"}`,
      });
      setReplayTarget(null);
      await load();
    } catch (err) {
      const apiErr = err as ApiError;
      pushToast({
        tone: "error",
        title: "Gagal memproses semula webhook",
        description: apiErr.message,
      });
    } finally {
      setReplaying(false);
    }
  };

  const columns: DataTableColumn<WebhookRow>[] = useMemo(
    () => [
      {
        key: "type",
        header: "Jenis Acara",
        render: (e) => (
          <div className="min-w-0 max-w-[16rem]">
            <p className="truncate font-mono text-xs font-semibold text-slate-100">
              {e.event_type}
            </p>
            <p className="truncate font-mono text-[10px] text-slate-500">{e.provider_event_id}</p>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (e) => <StatusBadge status={e.processing_status} />,
      },
      {
        key: "provider",
        header: "Penyedia",
        hideOnMobile: true,
        render: (e) => <span className="text-xs text-slate-300">{formatProvider(e.payment_provider)}</span>,
      },
      {
        key: "when",
        header: "Diterima",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (e) => <span className="text-xs text-slate-400">{formatDateTime(e.created_at)}</span>,
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (e) => (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewing(e)}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs font-medium text-slate-200 hover:border-cyan-400/40"
            >
              <Eye size={13} aria-hidden="true" />
              <span>Ringkasan</span>
            </button>
            {canReplay ? (
              <button
                type="button"
                onClick={() => setReplayTarget(e)}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Ulang Semula</span>
              </button>
            ) : null}
          </div>
        ),
      },
    ],
    [canReplay],
  );

  return (
    <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
            aria-hidden="true"
          >
            <Webhook size={18} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-50">Acara Webhook Pembayaran</h2>
            <p className="mt-1 text-xs text-slate-400">
              Log acara daripada penyedia pembayaran; ulang semula hanya tersedia untuk Super Admin.
            </p>
          </div>
        </div>
        <select
          aria-label="Penapis status webhook"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="h-10 cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
        >
          <option value="">Semua Status</option>
          <option value="processed">Processed</option>
          <option value="failed">Failed</option>
          <option value="ignored">Ignored</option>
          <option value="pending">Pending</option>
        </select>
      </div>

      <div className="mt-4">
        {loading ? (
          <LoadingSkeleton variant="table" rows={3} />
        ) : error ? (
          <ErrorState title="Gagal memuatkan webhook" message={error} onRetry={() => void load()} />
        ) : rows.length === 0 ? (
          <EmptyState
            title="Tiada acara webhook"
            description="Tiada acara webhook direkodkan untuk penapis ini."
          />
        ) : (
          <div className="space-y-3">
            <DataTable
              caption="Senarai acara webhook"
              columns={columns}
              rows={rows}
              rowKey={(e) => e.id}
            />
            <PaginationBar meta={meta} onPage={setPage} />
          </div>
        )}
      </div>

      <WebhookSummaryDialog event={viewing} onClose={() => setViewing(null)} />

      <ConfirmDialog
        open={Boolean(replayTarget)}
        title="Ulang Semula Acara Webhook"
        description={
          replayTarget
            ? `Proses semula acara "${replayTarget.event_type}" (${replayTarget.provider_event_id})? Hasil pemprosesan bergantung kepada keadaan langganan semasa.`
            : ""
        }
        confirmLabel="Ulang Semula"
        tone="warning"
        loading={replaying}
        onCancel={() => {
          if (!replaying) setReplayTarget(null);
        }}
        onConfirm={() => void handleConfirmReplay()}
      />
    </section>
  );
}
