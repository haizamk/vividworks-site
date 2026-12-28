// pragma: allowlist secret
import { AlertTriangle, Cpu, History, Layers, Power, RefreshCw, Save, ShieldCheck, X } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge, useToast } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type PlanRecord = {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  is_public: boolean;
  max_websites: number;
  website_quota_mode: string;
  max_subdomains: number;
  image_quota_limit: number;
  image_quota_mode: string;
  ai_edit_daily_limit: number | null;
  ai_edit_monthly_limit: number | null;
  ai_edit_lifetime_limit: number | null;
};

type RoutingConfigRecord = {
  id: number;
  plan_id: number;
  capability: "website_create" | "website_edit" | "image" | string;
  primary_model_id: string;
  backup_model_id: string;
  primary_timeout_ms: number;
  backup_timeout_ms: number;
  max_output_tokens: number | null;
  temperature: string | number | null;
  is_enabled: boolean;
  config_version: number;
  updated_at?: string | null;
  plan?: { id: number; code: string; name: string };
};

type AttemptRecord = {
  id: number;
  job_id: string;
  attempt_no: number;
  is_fallback: boolean;
  fallback_reason: string | null;
  model_requested: string;
  model_served: string | null;
  http_status: number | null;
  tokens_in: number;
  tokens_out: number;
  cost_usd: string | number | null;
  latency_ms: number | null;
  error_code: string | null;
  created_at: string | null;
  job?: {
    id: string;
    capability: string;
    plan_code: string;
    status: string;
    used_fallback: boolean;
    total_cost_usd: string | number;
  } | null;
};

type AuditLogRecord = {
  id: number;
  actor_user_id: string;
  action: string;
  target_type: string;
  target_id: string;
  reason: string | null;
  created_at: string | null;
};

type TabKey = "configs" | "plans" | "logs";

const CAPABILITY_LABELS: Record<string, string> = {
  website_create: "Bina Laman Web",
  website_edit: "AI Re-Edit",
  image: "Jana Imej AI",
};

function formatUsd(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return `$${num.toFixed(6).replace(/0+$/, "").replace(/\.$/, "")}`;
}

export function AiRoutingPage() {
  const { pushToast } = useToast();
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<TabKey>("configs");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [configs, setConfigs] = useState<RoutingConfigRecord[]>([]);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [editingConfig, setEditingConfig] = useState<RoutingConfigRecord | null>(null);
  const [primaryModelDraft, setPrimaryModelDraft] = useState("");
  const [backupModelDraft, setBackupModelDraft] = useState("");
  const [primaryTimeoutDraft, setPrimaryTimeoutDraft] = useState("100000");
  const [backupTimeoutDraft, setBackupTimeoutDraft] = useState("100000");
  const [configReason, setConfigReason] = useState("");
  const [configFormError, setConfigFormError] = useState<string | null>(null);
  const [savingConfigId, setSavingConfigId] = useState<number | null>(null);

  const [editingPlan, setEditingPlan] = useState<PlanRecord | null>(null);
  const [planDraft, setPlanDraft] = useState<{
    max_websites: string;
    max_subdomains: string;
    image_quota_limit: string;
    ai_edit_daily_limit: string;
    ai_edit_monthly_limit: string;
    ai_edit_lifetime_limit: string;
    is_active: boolean;
    is_public: boolean;
    reason: string;
  } | null>(null);
  const [planFormError, setPlanFormError] = useState<string | null>(null);
  const [savingPlanCode, setSavingPlanCode] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfgRes, planRes, attRes, logRes] = await Promise.all([
        platformStaffApi.get<{ data: RoutingConfigRecord[] }>("/ai-routing/configs"),
        platformStaffApi.get<{ data: PlanRecord[] }>("/ai-routing/plans"),
        platformStaffApi.get<{ data: AttemptRecord[] }>("/ai-routing/attempts"),
        platformStaffApi.get<{ data: AuditLogRecord[] }>("/ai-routing/audit-logs"),
      ]);
      setConfigs(cfgRes.data ?? []);
      setPlans(planRes.data ?? []);
      setAttempts(attRes.data ?? []);
      setAuditLogs(logRes.data ?? []);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr.message || "Gagal memuatkan konfigurasi AI Routing.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredConfigs = useMemo(() => {
    if (planFilter === "all") return configs;
    return configs.filter((c) => c.plan?.code === planFilter);
  }, [configs, planFilter]);

  function openEditConfig(cfg: RoutingConfigRecord) {
    setEditingConfig(cfg);
    setPrimaryModelDraft(cfg.primary_model_id);
    setBackupModelDraft(cfg.backup_model_id);
    setPrimaryTimeoutDraft(String(cfg.primary_timeout_ms));
    setBackupTimeoutDraft(String(cfg.backup_timeout_ms));
    setConfigReason("");
    setConfigFormError(null);
  }

  async function handleSaveConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingConfig) return;
    setSavingConfigId(editingConfig.id);
    setConfigFormError(null);
    try {
      const res = await platformStaffApi.patch<{ data: RoutingConfigRecord }>(
        `/ai-routing/configs/${editingConfig.id}`,
        {
          primary_model_id: primaryModelDraft.trim(),
          backup_model_id: backupModelDraft.trim(),
          primary_timeout_ms: Number(primaryTimeoutDraft),
          backup_timeout_ms: Number(backupTimeoutDraft),
          reason: configReason.trim() || undefined,
        },
      );
      setConfigs((prev) => prev.map((c) => (c.id === res.data.id ? res.data : c)));
      pushToast({
        title: `Konfigurasi ${res.data.plan?.name ?? ""} (${res.data.capability}) dikemas kini ke v${res.data.config_version}.`,
        tone: "success",
      });
      setEditingConfig(null);
      void loadAll();
    } catch (err) {
      const apiErr = err as ApiError;
      const firstFieldErr = apiErr.fields ? Object.values(apiErr.fields).flat()[0] : null;
      setConfigFormError(firstFieldErr || apiErr.message || "Gagal mengemas kini konfigurasi model.");
    } finally {
      setSavingConfigId(null);
    }
  }

  async function handleToggleKillSwitch(cfg: RoutingConfigRecord) {
    setSavingConfigId(cfg.id);
    try {
      const nextState = !cfg.is_enabled;
      const res = await platformStaffApi.patch<{ data: RoutingConfigRecord }>(
        `/ai-routing/configs/${cfg.id}`,
        {
          is_enabled: nextState,
          reason: nextState ? "Diaktifkan semula dari konsol Super Admin" : "Kill switch diaktifkan dari konsol Super Admin",
        },
      );
      setConfigs((prev) => prev.map((c) => (c.id === res.data.id ? res.data : c)));
      pushToast({
        title: nextState
          ? `Laluan ${cfg.plan?.name ?? ""} / ${cfg.capability} telah diaktifkan.`
          : `Laluan ${cfg.plan?.name ?? ""} / ${cfg.capability} telah dinyahaktifkan (kill switch).`,
        tone: nextState ? "success" : "info",
      });
      void loadAll();
    } catch (err) {
      const apiErr = err as ApiError;
      pushToast({
        title: apiErr.message || "Gagal menukar status kill switch.",
        tone: "error",
      });
    } finally {
      setSavingConfigId(null);
    }
  }

  function openEditPlan(plan: PlanRecord) {
    setEditingPlan(plan);
    setPlanDraft({
      max_websites: String(plan.max_websites),
      max_subdomains: String(plan.max_subdomains),
      image_quota_limit: String(plan.image_quota_limit),
      ai_edit_daily_limit: plan.ai_edit_daily_limit === null ? "" : String(plan.ai_edit_daily_limit),
      ai_edit_monthly_limit: plan.ai_edit_monthly_limit === null ? "" : String(plan.ai_edit_monthly_limit),
      ai_edit_lifetime_limit: plan.ai_edit_lifetime_limit === null ? "" : String(plan.ai_edit_lifetime_limit),
      is_active: plan.is_active,
      is_public: plan.is_public,
      reason: "",
    });
    setPlanFormError(null);
  }

  async function handleSavePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPlan || !planDraft) return;
    setSavingPlanCode(editingPlan.code);
    setPlanFormError(null);
    try {
      const res = await platformStaffApi.patch<{ data: PlanRecord }>(
        `/ai-routing/plans/${editingPlan.code}`,
        {
          max_websites: Number(planDraft.max_websites),
          max_subdomains: Number(planDraft.max_subdomains),
          image_quota_limit: Number(planDraft.image_quota_limit),
          ai_edit_daily_limit: planDraft.ai_edit_daily_limit.trim() === "" ? null : Number(planDraft.ai_edit_daily_limit),
          ai_edit_monthly_limit: planDraft.ai_edit_monthly_limit.trim() === "" ? null : Number(planDraft.ai_edit_monthly_limit),
          ai_edit_lifetime_limit: planDraft.ai_edit_lifetime_limit.trim() === "" ? null : Number(planDraft.ai_edit_lifetime_limit),
          is_active: planDraft.is_active,
          is_public: planDraft.is_public,
          reason: planDraft.reason.trim() || undefined,
        },
      );
      setPlans((prev) => prev.map((p) => (p.code === res.data.code ? res.data : p)));
      pushToast({
        title: `Had kuota pelan ${res.data.name} berjaya disimpan.`,
        tone: "success",
      });
      setEditingPlan(null);
      setPlanDraft(null);
      void loadAll();
    } catch (err) {
      const apiErr = err as ApiError;
      const firstFieldErr = apiErr.fields ? Object.values(apiErr.fields).flat()[0] : null;
      setPlanFormError(firstFieldErr || apiErr.message || "Gagal mengemas kini pelan.");
    } finally {
      setSavingPlanCode(null);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Cpu size={20} className="text-emerald-400" aria-hidden="true" />
            <h1 className="text-xl font-semibold tracking-tight text-white">AI Routing &amp; Pelan</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <ShieldCheck size={12} aria-hidden="true" />
              Super Admin
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Kawal model OpenRouter utama/sandaran, kill switch, had kuota Starter/Grow/Pro, dan rekod cubaan AI.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Muat semula
        </button>
      </header>

      <div
        role="tablist"
        aria-label="Bahagian AI Routing & Pelan"
        className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
      >
        {([
          { id: "configs", label: "Laluan Model AI", icon: Cpu },
          { id: "plans", label: "Had Kuota Pelan", icon: Layers },
          { id: "logs", label: "Log Cubaan & Audit", icon: History },
        ] as const).map(({ id, label, icon: Icon }) => {
          const selected = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                selected
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <LoadingSkeleton variant="table" rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAll()} />
      ) : (
        <>
          {activeTab === "configs" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-configs`}
              aria-labelledby={`${baseId}-tab-configs`}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Tapis mengikut pelan">
                {[
                  { value: "all", label: "Semua Pelan" },
                  { value: "starter", label: "Starter" },
                  { value: "grow", label: "Grow" },
                  { value: "pro", label: "Pro" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={planFilter === opt.value}
                    onClick={() => setPlanFilter(opt.value)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      planFilter === opt.value
                        ? "bg-slate-100 text-slate-950"
                        : "border border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {filteredConfigs.length === 0 ? (
                <EmptyState title="Tiada konfigurasi laluan" description="Tiada baris ai_routing_configs ditemui untuk tapisan ini." />
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Jadual konfigurasi laluan model AI"
                  className="overflow-auto rounded-xl border border-slate-800 bg-slate-950/60"
                >
                  <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Pelan / Keupayaan</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Model Utama</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Model Sandaran</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Timeout</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Versi</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Status</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredConfigs.map((cfg) => (
                        <tr key={cfg.id} className="hover:bg-slate-900/40">
                          <th scope="row" className="sticky left-0 bg-slate-950/90 px-4 py-3 font-medium text-white">
                            <div>{cfg.plan?.name ?? `#${cfg.plan_id}`}</div>
                            <div className="text-xs font-normal text-slate-400">
                              {CAPABILITY_LABELS[cfg.capability] ?? cfg.capability}
                            </div>
                          </th>
                          <td className="px-4 py-3 font-mono text-xs text-slate-200">{cfg.primary_model_id}</td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300">{cfg.backup_model_id}</td>
                          <td className="px-4 py-3 text-xs text-slate-300">
                            {Math.round(cfg.primary_timeout_ms / 1000)}s / {Math.round(cfg.backup_timeout_ms / 1000)}s
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-400">v{cfg.config_version}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={cfg.is_enabled ? "active" : "disabled"} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={savingConfigId === cfg.id}
                                onClick={() => void handleToggleKillSwitch(cfg)}
                                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                                  cfg.is_enabled
                                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                }`}
                              >
                                <Power size={12} aria-hidden="true" />
                                {cfg.is_enabled ? "Matikan" : "Aktifkan"}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditConfig(cfg)}
                                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-800"
                              >
                                Sunting
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {editingConfig && (
                <form
                  onSubmit={(e) => void handleSaveConfig(e)}
                  aria-labelledby={`${baseId}-edit-cfg-title`}
                  className="space-y-4 rounded-xl border border-emerald-500/30 bg-slate-900/90 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 id={`${baseId}-edit-cfg-title`} className="text-base font-semibold text-white">
                        Sunting Model — {editingConfig.plan?.name} ({CAPABILITY_LABELS[editingConfig.capability] ?? editingConfig.capability})
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400">
                        ID model disahkan terhadap katalog langsung OpenRouter sebelum disimpan.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Tutup borang sunting konfigurasi"
                      onClick={() => setEditingConfig(null)}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>

                  {configFormError && (
                    <div
                      role="alert"
                      aria-live="polite"
                      className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200"
                    >
                      <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{configFormError}</span>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor={`${baseId}-primary-model`} className="mb-1 block text-xs font-medium text-slate-300">
                        Model Utama (Primary)
                      </label>
                      <input
                        id={`${baseId}-primary-model`}
                        name="primary_model_id"
                        type="text"
                        required
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-invalid={Boolean(configFormError)}
                        value={primaryModelDraft}
                        onChange={(e) => {
                          setPrimaryModelDraft(e.target.value);
                          setConfigFormError(null);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-backup-model`} className="mb-1 block text-xs font-medium text-slate-300">
                        Model Sandaran (Backup)
                      </label>
                      <input
                        id={`${baseId}-backup-model`}
                        name="backup_model_id"
                        type="text"
                        required
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-invalid={Boolean(configFormError)}
                        value={backupModelDraft}
                        onChange={(e) => {
                          setBackupModelDraft(e.target.value);
                          setConfigFormError(null);
                        }}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-primary-timeout`} className="mb-1 block text-xs font-medium text-slate-300">
                        Timeout Utama (ms, 5000–300000)
                      </label>
                      <input
                        id={`${baseId}-primary-timeout`}
                        name="primary_timeout_ms"
                        type="number"
                        min={5000}
                        max={300000}
                        required
                        value={primaryTimeoutDraft}
                        onChange={(e) => setPrimaryTimeoutDraft(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-backup-timeout`} className="mb-1 block text-xs font-medium text-slate-300">
                        Timeout Sandaran (ms, 5000–300000)
                      </label>
                      <input
                        id={`${baseId}-backup-timeout`}
                        name="backup_timeout_ms"
                        type="number"
                        min={5000}
                        max={300000}
                        required
                        value={backupTimeoutDraft}
                        onChange={(e) => setBackupTimeoutDraft(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor={`${baseId}-config-reason`} className="mb-1 block text-xs font-medium text-slate-300">
                      Sebab perubahan (untuk rekod audit)
                    </label>
                    <input
                      id={`${baseId}-config-reason`}
                      name="reason"
                      type="text"
                      maxLength={500}
                      placeholder="Contoh: Tukar ke model lebih jimat kos"
                      value={configReason}
                      onChange={(e) => setConfigReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingConfig(null)}
                      className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingConfigId === editingConfig.id}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                    >
                      <Save size={14} aria-hidden="true" />
                      {savingConfigId === editingConfig.id ? "Menyimpan…" : "Simpan perubahan"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {activeTab === "plans" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-plans`}
              aria-labelledby={`${baseId}-tab-plans`}
              className="space-y-4"
            >
              <div className="grid gap-4 lg:grid-cols-3">
                {plans.map((plan) => (
                  <article
                    key={plan.code}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-base font-semibold text-white">{plan.name}</h2>
                          <p className="font-mono text-xs text-slate-400">{plan.code}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <StatusBadge status={plan.is_active ? "active" : "disabled"} />
                          <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                            {plan.is_public ? "Awam" : "Tersembunyi"}
                          </span>
                        </div>
                      </div>
                      <dl className="mt-4 space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Laman web</dt>
                          <dd className="font-medium text-white">{plan.max_websites} ({plan.website_quota_mode})</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Subdomain</dt>
                          <dd className="font-medium text-white">{plan.max_subdomains}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">Imej AI</dt>
                          <dd className="font-medium text-white">{plan.image_quota_limit} ({plan.image_quota_mode})</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">AI Re-Edit harian</dt>
                          <dd className="font-medium text-white">{plan.ai_edit_daily_limit ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">AI Re-Edit bulanan (MYT)</dt>
                          <dd className="font-medium text-white">{plan.ai_edit_monthly_limit ?? "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-slate-400">AI Re-Edit sepanjang hayat</dt>
                          <dd className="font-medium text-white">{plan.ai_edit_lifetime_limit ?? "—"}</dd>
                        </div>
                      </dl>
                    </div>
                    <button
                      type="button"
                      onClick={() => openEditPlan(plan)}
                      className="mt-5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
                    >
                      Sunting kuota {plan.name}
                    </button>
                  </article>
                ))}
              </div>

              {editingPlan && planDraft && (
                <form
                  onSubmit={(e) => void handleSavePlan(e)}
                  aria-labelledby={`${baseId}-edit-plan-title`}
                  className="space-y-4 rounded-xl border border-emerald-500/30 bg-slate-900/90 p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 id={`${baseId}-edit-plan-title`} className="text-base font-semibold text-white">
                      Sunting Had Kuota — {editingPlan.name} ({editingPlan.code})
                    </h2>
                    <button
                      type="button"
                      aria-label="Tutup borang sunting pelan"
                      onClick={() => {
                        setEditingPlan(null);
                        setPlanDraft(null);
                      }}
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <X size={16} aria-hidden="true" />
                    </button>
                  </div>

                  {planFormError && (
                    <div role="alert" aria-live="polite" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                      {planFormError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor={`${baseId}-max-websites`} className="mb-1 block text-xs font-medium text-slate-300">Maksimum laman web</label>
                      <input id={`${baseId}-max-websites`} type="number" min={1} required value={planDraft.max_websites} onChange={(e) => setPlanDraft({ ...planDraft, max_websites: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-max-subdomains`} className="mb-1 block text-xs font-medium text-slate-300">Maksimum subdomain</label>
                      <input id={`${baseId}-max-subdomains`} type="number" min={1} required value={planDraft.max_subdomains} onChange={(e) => setPlanDraft({ ...planDraft, max_subdomains: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-image-quota`} className="mb-1 block text-xs font-medium text-slate-300">Had imej AI</label>
                      <input id={`${baseId}-image-quota`} type="number" min={0} required value={planDraft.image_quota_limit} onChange={(e) => setPlanDraft({ ...planDraft, image_quota_limit: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-edit-daily`} className="mb-1 block text-xs font-medium text-slate-300">AI Re-Edit harian (kosong = tiada)</label>
                      <input id={`${baseId}-edit-daily`} type="number" min={0} value={planDraft.ai_edit_daily_limit} onChange={(e) => setPlanDraft({ ...planDraft, ai_edit_daily_limit: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-edit-monthly`} className="mb-1 block text-xs font-medium text-slate-300">AI Re-Edit bulanan MYT</label>
                      <input id={`${baseId}-edit-monthly`} type="number" min={0} value={planDraft.ai_edit_monthly_limit} onChange={(e) => setPlanDraft({ ...planDraft, ai_edit_monthly_limit: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                    <div>
                      <label htmlFor={`${baseId}-edit-lifetime`} className="mb-1 block text-xs font-medium text-slate-300">AI Re-Edit sepanjang hayat</label>
                      <input id={`${baseId}-edit-lifetime`} type="number" min={0} value={planDraft.ai_edit_lifetime_limit} onChange={(e) => setPlanDraft({ ...planDraft, ai_edit_lifetime_limit: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-6 pt-1 text-xs text-slate-200">
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={planDraft.is_active} onChange={(e) => setPlanDraft({ ...planDraft, is_active: e.target.checked })} />
                      Pelan aktif
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={planDraft.is_public} onChange={(e) => setPlanDraft({ ...planDraft, is_public: e.target.checked })} />
                      Papar kepada pelanggan (awam)
                    </label>
                  </div>

                  <div>
                    <label htmlFor={`${baseId}-plan-reason`} className="mb-1 block text-xs font-medium text-slate-300">Sebab perubahan</label>
                    <input id={`${baseId}-plan-reason`} type="text" maxLength={500} value={planDraft.reason} onChange={(e) => setPlanDraft({ ...planDraft, reason: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white" />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => { setEditingPlan(null); setPlanDraft(null); }} className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800">Batal</button>
                    <button type="submit" disabled={savingPlanCode === editingPlan.code} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60">
                      <Save size={14} aria-hidden="true" />
                      {savingPlanCode === editingPlan.code ? "Menyimpan…" : "Simpan kuota"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {activeTab === "logs" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-logs`}
              aria-labelledby={`${baseId}-tab-logs`}
              className="space-y-6"
            >
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-white">Log Cubaan Model AI (50 terkini)</h2>
                {attempts.length === 0 ? (
                  <EmptyState title="Tiada rekod cubaan" description="Belum ada panggilan model AI direkodkan dalam ai_generation_attempts." />
                ) : (
                  <div tabIndex={0} role="region" aria-label="Jadual log cubaan model AI" className="max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-slate-950/60">
                    <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400">
                        <tr>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Masa</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Pelan / Jenis</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Model</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">HTTP</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Token</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Latensi</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Kos</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {attempts.map((att) => (
                          <tr key={att.id} className="hover:bg-slate-900/40">
                            <td className="whitespace-nowrap px-3 py-2.5 text-slate-400">{formatDateTime(att.created_at)}</td>
                            <td className="px-3 py-2.5 text-slate-200">
                              <span>{att.job?.plan_code ?? "—"}</span>
                              <span className="mx-1 text-slate-600">/</span>
                              <span>{att.job?.capability ?? "—"}</span>
                              {att.is_fallback && (
                                <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">Fallback</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-slate-200">{att.model_served ?? att.model_requested}</td>
                            <td className="px-3 py-2.5 font-mono text-slate-300">{att.http_status ?? "—"}</td>
                            <td className="px-3 py-2.5 text-slate-300">{att.tokens_in} / {att.tokens_out}</td>
                            <td className="px-3 py-2.5 text-slate-300">{att.latency_ms !== null ? `${att.latency_ms} ms` : "—"}</td>
                            <td className="px-3 py-2.5 font-mono text-emerald-300">{formatUsd(att.cost_usd)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-white">Log Audit Perubahan AI Routing (50 terkini)</h2>
                {auditLogs.length === 0 ? (
                  <EmptyState title="Tiada rekod audit" description="Perubahan model atau had kuota pelan oleh Super Admin akan direkodkan di sini." />
                ) : (
                  <div tabIndex={0} role="region" aria-label="Jadual log audit AI Routing" className="max-h-[420px] overflow-auto rounded-xl border border-slate-800 bg-slate-950/60">
                    <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400">
                        <tr>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Masa</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Tindakan</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Sasaran</th>
                          <th className="border-b border-slate-800 px-3 py-2.5 font-medium">Sebab</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-900/40">
                            <td className="whitespace-nowrap px-3 py-2.5 text-slate-400">{formatDateTime(log.created_at)}</td>
                            <td className="px-3 py-2.5 font-mono text-slate-200">{log.action}</td>
                            <td className="px-3 py-2.5 font-mono text-slate-300">{log.target_type}:{log.target_id}</td>
                            <td className="px-3 py-2.5 text-slate-300">{log.reason ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
