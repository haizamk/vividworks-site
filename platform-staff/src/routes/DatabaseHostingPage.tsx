// pragma: allowlist secret
import {
  Activity,
  AlertTriangle,
  Archive,
  Database,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { EmptyState, ErrorState, LoadingSkeleton, StatusBadge, useToast } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import type { ApiError } from "@/lib/platformStaffTypes";

type ServerRecord = {
  id: string;
  code: string;
  name: string;
  region: string;
  engine: string;
  engine_version: string;
  private_host: string;
  public_host: string | null;
  pg_port: number;
  pgbouncer_tx_port: number;
  pgbouncer_session_port: number;
  max_databases: number;
  max_storage_bytes: number;
  active_instances_count?: number;
  status: string;
  health_checked_at: string | null;
  last_health_error: string | null;
};

type InstanceRecord = {
  id: string;
  tenant_id: string;
  display_name: string;
  db_name: string;
  owner_role: string;
  engine_version: string;
  status: string;
  enforcement_state: string;
  last_size_bytes: number;
  active_connections: number;
  created_at: string | null;
  suspended_at?: string | null;
  tenant?: { id: string; slug: string; name: string } | null;
  server?: { id: string; code: string; name: string; public_host: string | null } | null;
};

type BackupRecord = {
  id: string;
  backup_type?: string | null;
  type?: string | null;
  status: string;
  size_bytes?: number | null;
  storage_path?: string | null;
  storage_key?: string | null;
  created_at: string | null;
  completed_at?: string | null;
  server?: { id: string; code: string } | null;
  instance?: { id: string; db_name: string; tenant_id: string } | null;
};

type OperationRecord = {
  id: string;
  tenant_id: string | null;
  server_id: string | null;
  database_instance_id: string | null;
  actor_user_id: string | null;
  operation: string;
  status: string;
  error_summary: string | null;
  created_at: string | null;
  completed_at: string | null;
};

type TabKey = "servers" | "instances" | "backups" | "operations";

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) {
    return "0 MB";
  }
  if (bytes >= GB) {
    const gb = bytes / GB;
    return `${gb % 1 === 0 ? gb.toFixed(0) : gb.toFixed(1)} GB`;
  }
  const mb = bytes / MB;
  return `${mb < 1 ? mb.toFixed(2) : Math.round(mb)} MB`;
}

function firstApiError(err: unknown, fallback: string): string {
  const apiErr = err as ApiError;
  const fieldErr = apiErr?.fields ? Object.values(apiErr.fields).flat()[0] : null;
  return fieldErr || apiErr?.message || fallback;
}

export function DatabaseHostingPage() {
  const { pushToast } = useToast();
  const baseId = useId();
  const [activeTab, setActiveTab] = useState<TabKey>("servers");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [servers, setServers] = useState<ServerRecord[]>([]);
  const [instances, setInstances] = useState<InstanceRecord[]>([]);
  const [backups, setBackups] = useState<BackupRecord[]>([]);
  const [operations, setOperations] = useState<OperationRecord[]>([]);

  const [checkingServerId, setCheckingServerId] = useState<string | null>(null);
  const [actingInstanceId, setActingInstanceId] = useState<string | null>(null);

  // Native dialog refs
  const addServerDialogRef = useRef<HTMLDialogElement>(null);
  const suspendDialogRef = useRef<HTMLDialogElement>(null);
  const quotaDialogRef = useRef<HTMLDialogElement>(null);

  // Add server form state
  const [addServerOpen, setAddServerOpen] = useState(false);
  const [savingServer, setSavingServer] = useState(false);
  const [serverFormError, setServerFormError] = useState<string | null>(null);
  const [serverDraft, setServerDraft] = useState({
    code: "",
    name: "",
    region: "ap-southeast-sgp",
    engine_version: "18",
    private_host: "",
    public_host: "",
    pg_port: "5432",
    pgbouncer_tx_port: "6432",
    pgbouncer_session_port: "6433",
    provisioner_user: "gdh_provisioner",
    provisioner_password: "",
    max_databases: "250",
    max_storage_gb: "80",
  });

  // Suspend dialog state
  const [suspendTarget, setSuspendTarget] = useState<InstanceRecord | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  // Quota override dialog state
  const [quotaTarget, setQuotaTarget] = useState<InstanceRecord | null>(null);
  const [savingQuota, setSavingQuota] = useState(false);
  const [quotaFormError, setQuotaFormError] = useState<string | null>(null);
  const [quotaDraft, setQuotaDraft] = useState({
    plan_code: "",
    max_databases: "5",
    max_storage_gb: "2",
    max_connections_per_db: "10",
    allow_external_access: true,
    override_notes: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [srvRes, instRes, bkpRes, opRes] = await Promise.all([
        platformStaffApi.get<{ data: ServerRecord[] }>("/databases/servers"),
        platformStaffApi.get<{ data: InstanceRecord[] }>("/databases/instances"),
        platformStaffApi.get<{ data: BackupRecord[] }>("/databases/backups"),
        platformStaffApi.get<{ data: OperationRecord[] }>("/databases/operations"),
      ]);
      setServers(srvRes.data ?? []);
      setInstances(instRes.data ?? []);
      setBackups(bkpRes.data ?? []);
      setOperations(opRes.data ?? []);
    } catch (err) {
      setError(firstApiError(err, "Gagal memuatkan data GOSME Database Hosting."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const d = addServerDialogRef.current;
    if (addServerOpen && d && !d.open) {
      d.showModal();
    }
  }, [addServerOpen]);

  useEffect(() => {
    const d = suspendDialogRef.current;
    if (suspendTarget && d && !d.open) {
      d.showModal();
    }
  }, [suspendTarget]);

  useEffect(() => {
    const d = quotaDialogRef.current;
    if (quotaTarget && d && !d.open) {
      d.showModal();
    }
  }, [quotaTarget]);

  async function handleHealthCheck(server: ServerRecord) {
    setCheckingServerId(server.id);
    try {
      const res = await platformStaffApi.post<{ data: ServerRecord }>(
        `/databases/servers/${server.id}/health-check`,
      );
      setServers((prev) =>
        prev.map((s) => (s.id === res.data.id ? { ...s, ...res.data } : s)),
      );
      pushToast({
        title:
          res.data.status === "active"
            ? `Pelayan ${server.code} sihat dan aktif.`
            : `Semakan kesihatan ${server.code}: ${res.data.last_health_error || res.data.status}`,
        tone: res.data.status === "active" ? "success" : "error",
      });
    } catch (err) {
      pushToast({
        title: firstApiError(err, `Gagal menyemak kesihatan ${server.code}.`),
        tone: "error",
      });
    } finally {
      setCheckingServerId(null);
    }
  }

  async function handleRegisterServer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingServer(true);
    setServerFormError(null);
    try {
      const storageGb = Number(serverDraft.max_storage_gb);
      const payload = {
        code: serverDraft.code.trim(),
        name: serverDraft.name.trim(),
        region: serverDraft.region.trim() || "ap-southeast-sgp",
        engine_version: serverDraft.engine_version.trim() || "18",
        private_host: serverDraft.private_host.trim(),
        public_host: serverDraft.public_host.trim() || null,
        pg_port: Number(serverDraft.pg_port) || 5432,
        pgbouncer_tx_port: Number(serverDraft.pgbouncer_tx_port) || 6432,
        pgbouncer_session_port: Number(serverDraft.pgbouncer_session_port) || 6433,
        provisioner_user: serverDraft.provisioner_user.trim() || "gdh_provisioner",
        provisioner_password: serverDraft.provisioner_password || null,
        max_databases: Number(serverDraft.max_databases) || 250,
        max_storage_bytes: Math.max(1, Math.round(storageGb * GB)),
      };
      const res = await platformStaffApi.post<{ data: ServerRecord }>("/databases/servers", payload);
      addServerDialogRef.current?.close();
      setAddServerOpen(false);
      setServerDraft({
        code: "",
        name: "",
        region: "ap-southeast-sgp",
        engine_version: "18",
        private_host: "",
        public_host: "",
        pg_port: "5432",
        pgbouncer_tx_port: "6432",
        pgbouncer_session_port: "6433",
        provisioner_user: "gdh_provisioner",
        provisioner_password: "",
        max_databases: "250",
        max_storage_gb: "80",
      });
      pushToast({
        title: `Pelayan cluster ${res.data.code} berjaya didaftarkan.`,
        tone: "success",
      });
      void loadAll();
    } catch (err) {
      setServerFormError(firstApiError(err, "Gagal mendaftarkan pelayan cluster baharu."));
    } finally {
      setSavingServer(false);
    }
  }

  async function handleConfirmSuspend() {
    if (!suspendTarget) return;
    setActingInstanceId(suspendTarget.id);
    try {
      await platformStaffApi.post<{ data: InstanceRecord }>(
        `/databases/instances/${suspendTarget.id}/suspend`,
        { reason: suspendReason.trim() || undefined },
      );
      suspendDialogRef.current?.close();
      pushToast({
        title: `Database ${suspendTarget.db_name} telah digantung.`,
        tone: "info",
      });
      setSuspendTarget(null);
      setSuspendReason("");
      void loadAll();
    } catch (err) {
      pushToast({
        title: firstApiError(err, "Gagal menggantung database."),
        tone: "error",
      });
    } finally {
      setActingInstanceId(null);
    }
  }

  async function handleRestoreInstance(inst: InstanceRecord) {
    setActingInstanceId(inst.id);
    try {
      await platformStaffApi.post<{ data: InstanceRecord }>(
        `/databases/instances/${inst.id}/restore`,
      );
      pushToast({
        title: `Database ${inst.db_name} telah dipulihkan.`,
        tone: "success",
      });
      void loadAll();
    } catch (err) {
      pushToast({
        title: firstApiError(err, "Gagal memulihkan database."),
        tone: "error",
      });
    } finally {
      setActingInstanceId(null);
    }
  }

  function openQuotaModal(inst: InstanceRecord) {
    setQuotaFormError(null);
    setQuotaDraft({
      plan_code: "",
      max_databases: "5",
      max_storage_gb: "2",
      max_connections_per_db: "10",
      allow_external_access: true,
      override_notes: "",
    });
    setQuotaTarget(inst);
  }

  async function handleSaveQuota(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quotaTarget) return;
    setSavingQuota(true);
    setQuotaFormError(null);
    try {
      const storageBytes = Math.max(0, Math.round(Number(quotaDraft.max_storage_gb) * GB));
      await platformStaffApi.put(`/databases/quotas/${quotaTarget.tenant_id}`, {
        plan_code: quotaDraft.plan_code.trim() || null,
        max_databases: Number(quotaDraft.max_databases),
        max_storage_bytes: storageBytes,
        max_connections_per_db: Number(quotaDraft.max_connections_per_db),
        allow_external_access: quotaDraft.allow_external_access,
        override_notes: quotaDraft.override_notes.trim() || null,
      });
      quotaDialogRef.current?.close();
      pushToast({
        title: `Kuota database untuk ${quotaTarget.tenant?.name ?? quotaTarget.tenant_id} dikemas kini.`,
        tone: "success",
      });
      setQuotaTarget(null);
      void loadAll();
    } catch (err) {
      setQuotaFormError(firstApiError(err, "Gagal mengemas kini kuota database pelanggan."));
    } finally {
      setSavingQuota(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Database size={20} className="text-emerald-400" aria-hidden="true" />
            <h1 className="text-xl font-semibold tracking-tight text-white">
              Database Hosting (GDH)
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
              <ShieldCheck size={12} aria-hidden="true" />
              Super Admin
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Urus pelayan cluster PostgreSQL 18, database pelanggan, override kuota, rekod backup S3, dan log operasi.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat semula
          </button>
          <button
            type="button"
            onClick={() => {
              setServerFormError(null);
              setAddServerOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
          >
            <Plus size={15} aria-hidden="true" />
            Daftar Pelayan
          </button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Bahagian Database Hosting"
        className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
      >
        {([
          { id: "servers", label: "Pelayan Cluster", icon: Server, count: servers.length },
          { id: "instances", label: "Database Pelanggan", icon: Database, count: instances.length },
          { id: "backups", label: "Backup", icon: Archive, count: backups.length },
          { id: "operations", label: "Log Operasi", icon: History, count: operations.length },
        ] as const).map(({ id, label, icon: Icon, count }) => {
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
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                selected
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-500/30"
                  : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
              }`}
            >
              <Icon size={15} aria-hidden="true" />
              {label}
              <span className="rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                {count}
              </span>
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
          {/* Tab 1: Cluster Servers */}
          {activeTab === "servers" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-servers`}
              aria-labelledby={`${baseId}-tab-servers`}
              className="space-y-4"
            >
              {servers.length === 0 ? (
                <EmptyState
                  title="Tiada pelayan cluster berdaftar"
                  description="Klik 'Daftar Pelayan' untuk menambah pelayan PostgreSQL 18 GDH."
                />
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Jadual pelayan cluster GDH"
                  className="overflow-auto rounded-xl border border-slate-800 bg-slate-950/60"
                >
                  <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Kod / Nama</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Hos &amp; Port</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Kapasiti</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Semakan Kesihatan</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Status</th>
                        <th className="border-b border-slate-800 px-4 py-3 text-right font-medium">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {servers.map((srv) => (
                        <tr key={srv.id} className="hover:bg-slate-900/40">
                          <th scope="row" className="sticky left-0 bg-slate-950/90 px-4 py-3 font-medium text-white">
                            <div className="font-mono text-emerald-300">{srv.code}</div>
                            <div className="text-xs font-normal text-slate-400">
                              {srv.name} · PG {srv.engine_version} ({srv.region})
                            </div>
                          </th>
                          <td className="px-4 py-3 font-mono text-xs text-slate-200">
                            <div>Privat: {srv.private_host}:{srv.pg_port}</div>
                            <div className="text-slate-400">
                              Awam: {srv.public_host ?? "—"} (Tx:{srv.pgbouncer_tx_port} / Ses:{srv.pgbouncer_session_port})
                            </div>
                          </td>
                          <td className="vw-tabular-nums px-4 py-3 text-xs text-slate-300">
                            <div>
                              {srv.active_instances_count ?? 0} / {srv.max_databases} DB
                            </div>
                            <div className="text-slate-400">{formatBytes(srv.max_storage_bytes)}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            <div>{formatDateTime(srv.health_checked_at)}</div>
                            {srv.last_health_error ? (
                              <div className="mt-0.5 text-[11px] text-rose-300">
                                {srv.last_health_error}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={srv.status === "active" ? "active" : "failed"} />
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={checkingServerId === srv.id}
                              onClick={() => void handleHealthCheck(srv)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40 hover:bg-slate-800 disabled:opacity-50"
                            >
                              <Activity size={13} aria-hidden="true" />
                              {checkingServerId === srv.id ? "Menyemak…" : "Semak Kesihatan"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Tab 2: Customer Instances */}
          {activeTab === "instances" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-instances`}
              aria-labelledby={`${baseId}-tab-instances`}
              className="space-y-4"
            >
              {instances.length === 0 ? (
                <EmptyState
                  title="Tiada database pelanggan"
                  description="Database yang dicipta oleh pelanggan GOSME akan dipaparkan di sini."
                />
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Jadual database pelanggan GDH"
                  className="overflow-auto rounded-xl border border-slate-800 bg-slate-950/60"
                >
                  <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
                    <thead className="sticky top-0 z-10 bg-slate-900/95 text-xs uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Database</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Akaun Perniagaan</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Cluster</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Saiz / Sambungan</th>
                        <th className="border-b border-slate-800 px-4 py-3 font-medium">Status</th>
                        <th className="border-b border-slate-800 px-4 py-3 text-right font-medium">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {instances.map((inst) => (
                        <tr key={inst.id} className="hover:bg-slate-900/40">
                          <th scope="row" className="sticky left-0 bg-slate-950/90 px-4 py-3 font-medium text-white">
                            <div>{inst.display_name}</div>
                            <div className="font-mono text-xs font-normal text-slate-400">{inst.db_name}</div>
                          </th>
                          <td className="px-4 py-3 text-xs text-slate-200">
                            <div>{inst.tenant?.name ?? "—"}</div>
                            <div className="font-mono text-slate-400">{inst.tenant?.slug ?? inst.tenant_id}</div>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-300">
                            {inst.server?.code ?? "—"}
                          </td>
                          <td className="vw-tabular-nums px-4 py-3 text-xs text-slate-300">
                            <div>{formatBytes(inst.last_size_bytes)}</div>
                            <div className="text-slate-400">{inst.active_connections} aktif</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge status={inst.status} />
                              {inst.enforcement_state !== "normal" ? (
                                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                                  {inst.enforcement_state}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              {inst.status !== "deleted" ? (
                                <button
                                  type="button"
                                  onClick={() => openQuotaModal(inst)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 hover:bg-slate-800"
                                >
                                  <SlidersHorizontal size={12} aria-hidden="true" />
                                  Override Kuota
                                </button>
                              ) : null}
                              {inst.status === "suspended" ? (
                                <button
                                  type="button"
                                  disabled={actingInstanceId === inst.id}
                                  onClick={() => void handleRestoreInstance(inst)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                                >
                                  <PlayCircle size={12} aria-hidden="true" />
                                  Pulih
                                </button>
                              ) : inst.status === "active" ? (
                                <button
                                  type="button"
                                  disabled={actingInstanceId === inst.id}
                                  onClick={() => {
                                    setSuspendReason("");
                                    setSuspendTarget(inst);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
                                >
                                  <PauseCircle size={12} aria-hidden="true" />
                                  Gantung
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Tab 3: Backups */}
          {activeTab === "backups" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-backups`}
              aria-labelledby={`${baseId}-tab-backups`}
              className="space-y-4"
            >
              {backups.length === 0 ? (
                <EmptyState
                  title="Tiada rekod backup dalam jadual"
                  description="Rekod backup fizikal/logikal pgBackRest & Restic ke OVHcloud S3 yang didaftarkan melalui API akan dipaparkan di sini."
                />
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Jadual rekod backup GDH"
                  className="overflow-auto rounded-xl border border-slate-800 bg-slate-950/60"
                >
                  <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400">
                      <tr>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Masa</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Cluster / DB</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Jenis</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Saiz</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Status</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Laluan Storan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {backups.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-900/40">
                          <td className="whitespace-nowrap px-4 py-2.5 text-slate-400">
                            {formatDateTime(b.created_at)}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-200">
                            {b.server?.code ?? "—"} / {b.instance?.db_name ?? "cluster"}
                          </td>
                          <td className="px-4 py-2.5 text-slate-300">
                            {b.backup_type ?? b.type ?? "—"}
                          </td>
                          <td className="vw-tabular-nums px-4 py-2.5 text-slate-300">
                            {formatBytes(b.size_bytes)}
                          </td>
                          <td className="px-4 py-2.5">
                            <StatusBadge status={b.status} />
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-400">
                            {b.storage_path ?? b.storage_key ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Tab 4: Operations Log */}
          {activeTab === "operations" && (
            <section
              role="tabpanel"
              id={`${baseId}-panel-operations`}
              aria-labelledby={`${baseId}-tab-operations`}
              className="space-y-4"
            >
              {operations.length === 0 ? (
                <EmptyState
                  title="Tiada log operasi"
                  description="Belum ada tindakan provisioning atau penyelenggaraan direkodkan dalam database_operations."
                />
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Jadual log operasi GDH"
                  className="max-h-[500px] overflow-auto rounded-xl border border-slate-800 bg-slate-950/60"
                >
                  <table className="min-w-full border-separate border-spacing-0 text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-900 text-slate-400">
                      <tr>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Masa</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Operasi</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Status</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Tenant / Instance</th>
                        <th className="border-b border-slate-800 px-4 py-2.5 font-medium">Ringkasan Ralat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {operations.map((op) => (
                        <tr key={op.id} className="hover:bg-slate-900/40">
                          <td className="whitespace-nowrap px-4 py-2.5 text-slate-400">
                            {formatDateTime(op.created_at)}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-emerald-300">{op.operation}</td>
                          <td className="px-4 py-2.5">
                            <StatusBadge status={op.status} />
                          </td>
                          <td className="px-4 py-2.5 font-mono text-slate-400">
                            <div>{op.tenant_id ?? "—"}</div>
                            {op.database_instance_id ? (
                              <div className="text-[11px] text-slate-500">
                                {op.database_instance_id}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4 py-2.5 text-rose-300">
                            {op.error_summary ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Native Modal: Register Cluster Server */}
      <dialog
        ref={addServerDialogRef}
        aria-labelledby={`${baseId}-add-srv-title`}
        onClose={() => {
          if (addServerDialogRef.current) addServerDialogRef.current.returnValue = "";
          setAddServerOpen(false);
        }}
        className="m-auto w-[min(calc(100vw-2rem),40rem)] rounded-2xl border border-slate-700 bg-[#0B1324] p-0 text-slate-100 shadow-2xl"
      >
        <form onSubmit={(e) => void handleRegisterServer(e)} className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 id={`${baseId}-add-srv-title`} className="text-lg font-semibold text-white">
                Daftar Pelayan Cluster GDH
              </h1>
              <p className="mt-0.5 text-xs text-slate-400">
                Masukkan maklumat rangkaian privat/awam dan kredential provisioner PostgreSQL 18.
              </p>
            </div>
            <button
              type="button"
              aria-label="Tutup dialog daftar pelayan"
              onClick={() => addServerDialogRef.current?.close()}
              className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          {serverFormError ? (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{serverFormError}</span>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${baseId}-srv-code`} className="mb-1 block text-xs font-medium text-slate-300">
                Kod Pelayan (a-z, 0-9, -)
              </label>
              <input
                id={`${baseId}-srv-code`}
                required
                autoFocus
                pattern="[a-z0-9-]+"
                value={serverDraft.code}
                onChange={(e) => setServerDraft({ ...serverDraft, code: e.target.value })}
                placeholder="gdh-pg-02"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-name`} className="mb-1 block text-xs font-medium text-slate-300">
                Nama Paparan
              </label>
              <input
                id={`${baseId}-srv-name`}
                required
                value={serverDraft.name}
                onChange={(e) => setServerDraft({ ...serverDraft, name: e.target.value })}
                placeholder="GDH PostgreSQL Cluster #2"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-private`} className="mb-1 block text-xs font-medium text-slate-300">
                Hos Privat (wajib)
              </label>
              <input
                id={`${baseId}-srv-private`}
                required
                value={serverDraft.private_host}
                onChange={(e) => setServerDraft({ ...serverDraft, private_host: e.target.value })}
                placeholder="10.88.0.11"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-public`} className="mb-1 block text-xs font-medium text-slate-300">
                Hos Awam TLS (pilihan)
              </label>
              <input
                id={`${baseId}-srv-public`}
                value={serverDraft.public_host}
                onChange={(e) => setServerDraft({ ...serverDraft, public_host: e.target.value })}
                placeholder="db2.gosme.my"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-user`} className="mb-1 block text-xs font-medium text-slate-300">
                Pengguna Provisioner
              </label>
              <input
                id={`${baseId}-srv-user`}
                value={serverDraft.provisioner_user}
                onChange={(e) => setServerDraft({ ...serverDraft, provisioner_user: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-pass`} className="mb-1 block text-xs font-medium text-slate-300">
                Kata Laluan Provisioner
              </label>
              <input
                id={`${baseId}-srv-pass`}
                type="password"
                autoComplete="new-password"
                value={serverDraft.provisioner_password}
                onChange={(e) => setServerDraft({ ...serverDraft, provisioner_password: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-maxdb`} className="mb-1 block text-xs font-medium text-slate-300">
                Maksimum Database
              </label>
              <input
                id={`${baseId}-srv-maxdb`}
                type="number"
                min={1}
                max={5000}
                value={serverDraft.max_databases}
                onChange={(e) => setServerDraft({ ...serverDraft, max_databases: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor={`${baseId}-srv-maxgb`} className="mb-1 block text-xs font-medium text-slate-300">
                Kapasiti Storan (GB)
              </label>
              <input
                id={`${baseId}-srv-maxgb`}
                type="number"
                min={1}
                value={serverDraft.max_storage_gb}
                onChange={(e) => setServerDraft({ ...serverDraft, max_storage_gb: e.target.value })}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => addServerDialogRef.current?.close()}
              className="cursor-pointer rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingServer}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
            >
              <Save size={14} aria-hidden="true" />
              {savingServer ? "Menyimpan…" : "Simpan Pelayan"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Native Modal: Confirm Suspend Instance */}
      <dialog
        ref={suspendDialogRef}
        aria-labelledby={`${baseId}-suspend-title`}
        onClose={() => {
          if (suspendDialogRef.current) suspendDialogRef.current.returnValue = "";
          setSuspendTarget(null);
          setSuspendReason("");
        }}
        className="m-auto w-[min(calc(100vw-2rem),28rem)] rounded-2xl border border-amber-500/30 bg-[#0B1324] p-0 text-slate-100 shadow-2xl"
      >
        {suspendTarget ? (
          <div className="space-y-4 p-6">
            <h1 id={`${baseId}-suspend-title`} className="text-lg font-semibold text-amber-200">
              Gantung Database {suspendTarget.db_name}?
            </h1>
            <p className="text-xs leading-5 text-slate-300">
              Sambungan baharu ke <span className="font-mono text-white">{suspendTarget.db_name}</span>{" "}
              akan disekat sehingga dipulihkan semula oleh Super Admin.
            </p>
            <div>
              <label htmlFor={`${baseId}-suspend-reason`} className="mb-1 block text-xs font-medium text-slate-300">
                Sebab penggantungan (pilihan)
              </label>
              <input
                id={`${baseId}-suspend-reason`}
                type="text"
                maxLength={500}
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                placeholder="Contoh: Tunggakan bayaran atau penyalahgunaan"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <form method="dialog">
                <button
                  value="cancel"
                  autoFocus
                  disabled={actingInstanceId === suspendTarget.id}
                  className="cursor-pointer rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Batal
                </button>
              </form>
              <button
                type="button"
                disabled={actingInstanceId === suspendTarget.id}
                onClick={() => void handleConfirmSuspend()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 disabled:opacity-60"
              >
                <PauseCircle size={13} aria-hidden="true" />
                {actingInstanceId === suspendTarget.id ? "Menggantung…" : "Ya, Gantung"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

      {/* Native Modal: Override Tenant Quota */}
      <dialog
        ref={quotaDialogRef}
        aria-labelledby={`${baseId}-quota-title`}
        onClose={() => {
          if (quotaDialogRef.current) quotaDialogRef.current.returnValue = "";
          setQuotaTarget(null);
        }}
        className="m-auto w-[min(calc(100vw-2rem),32rem)] rounded-2xl border border-slate-700 bg-[#0B1324] p-0 text-slate-100 shadow-2xl"
      >
        {quotaTarget ? (
          <form onSubmit={(e) => void handleSaveQuota(e)} className="space-y-4 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 id={`${baseId}-quota-title`} className="text-lg font-semibold text-white">
                  Override Kuota Database
                </h1>
                <p className="mt-0.5 text-xs text-slate-400">
                  Akaun: <span className="text-slate-200">{quotaTarget.tenant?.name ?? quotaTarget.tenant_id}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog override kuota"
                onClick={() => quotaDialogRef.current?.close()}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {quotaFormError ? (
              <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                {quotaFormError}
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${baseId}-q-maxdb`} className="mb-1 block text-xs font-medium text-slate-300">
                  Maksimum Database
                </label>
                <input
                  id={`${baseId}-q-maxdb`}
                  type="number"
                  min={0}
                  max={1000}
                  required
                  autoFocus
                  value={quotaDraft.max_databases}
                  onChange={(e) => setQuotaDraft({ ...quotaDraft, max_databases: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-q-storage`} className="mb-1 block text-xs font-medium text-slate-300">
                  Had Storan (GB)
                </label>
                <input
                  id={`${baseId}-q-storage`}
                  type="number"
                  min={0}
                  step="0.5"
                  required
                  value={quotaDraft.max_storage_gb}
                  onChange={(e) => setQuotaDraft({ ...quotaDraft, max_storage_gb: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label htmlFor={`${baseId}-q-conn`} className="mb-1 block text-xs font-medium text-slate-300">
                  Sambungan / Database
                </label>
                <input
                  id={`${baseId}-q-conn`}
                  type="number"
                  min={0}
                  max={200}
                  value={quotaDraft.max_connections_per_db}
                  onChange={(e) => setQuotaDraft({ ...quotaDraft, max_connections_per_db: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-200">
                  <input
                    type="checkbox"
                    checked={quotaDraft.allow_external_access}
                    onChange={(e) =>
                      setQuotaDraft({ ...quotaDraft, allow_external_access: e.target.checked })
                    }
                  />
                  Benarkan akses luaran TLS
                </label>
              </div>
            </div>

            <div>
              <label htmlFor={`${baseId}-q-notes`} className="mb-1 block text-xs font-medium text-slate-300">
                Nota override
              </label>
              <input
                id={`${baseId}-q-notes`}
                type="text"
                maxLength={500}
                value={quotaDraft.override_notes}
                onChange={(e) => setQuotaDraft({ ...quotaDraft, override_notes: e.target.value })}
                placeholder="Contoh: Tambahan khas klien korporat"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => quotaDialogRef.current?.close()}
                className="cursor-pointer rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingQuota}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                <Save size={14} aria-hidden="true" />
                {savingQuota ? "Menyimpan…" : "Simpan Kuota"}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </div>
  );
}
