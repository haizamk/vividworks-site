import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  createTenantDatabase,
  deleteTenantDatabase,
  getTenantDatabase,
  listTenantDatabases,
  rotateDatabaseCredentials,
  type DatabaseConnectionInfo,
  type DatabaseInstanceItem,
  type DatabaseQuotaSummary,
} from "../../lib/databaseHostingApi.ts";
import { formatBytes } from "../../lib/hostingUsageApi.ts";
import { IdentityApiError } from "../../lib/identityApi.ts";
import { listProjects, type ProjectListItem } from "../../lib/projectApi.ts";
import { StudioShell } from "./Shell.tsx";

let lastCopyAnnouncement = "";

function CopyValueButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  async function handleCopy() {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      } else {
        throw new Error("Clipboard unavailable");
      }
    } catch {
      ok = false;
    }

    let message = ok ? "Disalin" : "Gagal menyalin";
    if (message === lastCopyAnnouncement) {
      message += "\u00A0";
    }
    lastCopyAnnouncement = message;

    setStatus(ok ? "copied" : "failed");
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));

    timerRef.current = window.setTimeout(() => {
      setStatus("idle");
      setAnnouncement("");
    }, 2000);
  }

  return (
    <span className="relative inline-flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={label}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className={`inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border px-2 text-xs font-medium transition-colors ${
          status === "copied"
            ? "border-[#0B7A5C] bg-[#EDF7F2] text-[#0B7A5C]"
            : status === "failed"
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0] hover:text-[#111827]"
        }`}
      >
        {status === "copied" ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Copy size={14} aria-hidden="true" />
        )}
      </button>
      <span
        role="status"
        className={`text-[11px] font-medium transition-opacity duration-150 ${
          announcement
            ? status === "failed"
              ? "text-red-700 opacity-100"
              : "text-[#0B7A5C] opacity-100"
            : "sr-only opacity-0"
        }`}
      >
        {announcement}
      </span>
    </span>
  );
}

function statusMeta(status: string): { label: string; className: string } {
  switch (status.toLowerCase()) {
    case "active":
      return {
        label: "Aktif",
        className: "border-[#D4ECDF] bg-[#EDF7F2] text-[#0B7A5C]",
      };
    case "provisioning":
      return {
        label: "Sedang Disediakan",
        className: "border-cyan-200 bg-cyan-50 text-cyan-800",
      };
    case "suspended":
      return {
        label: "Digantung",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "failed":
      return {
        label: "Gagal",
        className: "border-red-200 bg-red-50 text-red-800",
      };
    case "deleting":
      return {
        label: "Sedang Dipadam",
        className: "border-slate-200 bg-slate-100 text-slate-700",
      };
    default:
      return {
        label: status,
        className: "border-[#E5E3DC] bg-[#F9F8F5] text-[#4B5563]",
      };
  }
}

function enforcementMeta(state: string): { label: string; className: string } | null {
  switch (state.toLowerCase()) {
    case "soft_warn":
      return {
        label: "Amaran 80%",
        className: "border-amber-200 bg-amber-50 text-amber-800",
      };
    case "critical_warn":
      return {
        label: "Amaran Kritikal 95%",
        className: "border-orange-200 bg-orange-50 text-orange-800",
      };
    case "read_only":
      return {
        label: "Baca Sahaja",
        className: "border-red-200 bg-red-50 text-red-800",
      };
    case "suspended":
      return {
        label: "Digantung",
        className: "border-red-200 bg-red-50 text-red-800",
      };
    default:
      return null;
  }
}

function formatPlanLabel(code: string): string {
  const normalized = code.trim().toLowerCase();
  if (normalized === "grow") return "Grow";
  if (normalized === "pro" || normalized === "professional") return "Pro";
  if (normalized === "elite" || normalized === "agency") return "Elite";
  if (normalized === "free") return "Percuma";
  return "Starter";
}

function formatMalayDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `gdh-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function DatabasesPage() {
  const baseId = useId();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState<DatabaseQuotaSummary | null>(null);
  const [instances, setInstances] = useState<DatabaseInstanceItem[]>([]);
  const [projects, setProjects] = useState<ProjectListItem[]>([]);

  // Create form state
  const [displayName, setDisplayName] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Dialog refs & active target state
  const credDialogRef = useRef<HTMLDialogElement>(null);
  const rotateDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  const [credTarget, setCredTarget] = useState<{
    displayName: string;
    dbName: string;
    connection: DatabaseConnectionInfo;
    heading: string;
  } | null>(null);
  const [credLoadingId, setCredLoadingId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [rotateTarget, setRotateTarget] = useState<DatabaseInstanceItem | null>(null);
  const [rotating, setRotating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DatabaseInstanceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dbRes, projRes] = await Promise.all([
        listTenantDatabases(),
        listProjects({ page: 1, perPage: 50 }).catch(() => null),
      ]);
      setQuota(dbRes.quota);
      setInstances(dbRes.data ?? []);
      if (projRes?.data) {
        setProjects(projRes.data);
      }
    } catch (err) {
      const message =
        err instanceof IdentityApiError
          ? err.message
          : "Gagal memuatkan maklumat pangkalan data.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Open native modals after React commits their content
  useEffect(() => {
    const dialog = credDialogRef.current;
    if (credTarget && dialog && !dialog.open) {
      setShowPassword(false);
      dialog.showModal();
    }
  }, [credTarget]);

  useEffect(() => {
    const dialog = rotateDialogRef.current;
    if (rotateTarget && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [rotateTarget]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (deleteTarget && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [deleteTarget]);

  const gdhSupported = Boolean(
    quota && quota.max_databases > 0 && quota.max_storage_bytes > 0,
  );
  const countQuotaReached = Boolean(
    quota && quota.max_databases > 0 && quota.used_databases >= quota.max_databases,
  );
  const storagePercent = quota ? Math.min(100, Math.max(0, quota.usage_percent)) : 0;
  const countPercent =
    quota && quota.max_databases > 0
      ? Math.min(100, Math.round((quota.used_databases / quota.max_databases) * 100))
      : 0;

  async function handleCreateDatabase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = displayName.trim();
    if (trimmed.length < 2) {
      setCreateError("Nama paparan mestilah sekurang-kurangnya 2 aksara.");
      return;
    }

    setCreating(true);
    setCreateError(null);
    setNotice(null);
    try {
      const res = await createTenantDatabase({
        display_name: trimmed,
        project_id: selectedProjectId || null,
        idempotency_key: generateIdempotencyKey(),
      });
      setDisplayName("");
      setSelectedProjectId("");
      setNotice(`Pangkalan data "${res.data.display_name}" berjaya dicipta.`);
      setCredTarget({
        displayName: res.data.display_name,
        dbName: res.data.db_name,
        connection: res.data.connection,
        heading: "Pangkalan Data Berjaya Dicipta",
      });
      await loadData();
    } catch (err) {
      setCreateError(
        err instanceof IdentityApiError
          ? err.message
          : "Gagal mencipta pangkalan data baharu.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenCredentials(item: DatabaseInstanceItem) {
    setCredLoadingId(item.id);
    setError(null);
    try {
      const res = await getTenantDatabase(item.id);
      if (!res.data.connection) {
        setNotice("Kredential aktif tidak dijumpai. Sila tukar kata laluan untuk menjana kredential baharu.");
        return;
      }
      setCredTarget({
        displayName: res.data.display_name,
        dbName: res.data.db_name,
        connection: res.data.connection,
        heading: `Kredential Sambungan — ${res.data.display_name}`,
      });
    } catch (err) {
      setNotice(
        err instanceof IdentityApiError
          ? err.message
          : "Gagal memuatkan kredential pangkalan data.",
      );
    } finally {
      setCredLoadingId(null);
    }
  }

  async function handleConfirmRotate() {
    if (!rotateTarget) return;
    setRotating(true);
    setNotice(null);
    try {
      const target = rotateTarget;
      const res = await rotateDatabaseCredentials(target.id);
      rotateDialogRef.current?.close();
      setRotateTarget(null);
      setNotice(`Kata laluan untuk "${target.display_name}" telah ditukar.`);
      setCredTarget({
        displayName: target.display_name,
        dbName: target.db_name,
        connection: res.data.connection,
        heading: `Kata Laluan Baharu — ${target.display_name}`,
      });
    } catch (err) {
      rotateDialogRef.current?.close();
      setRotateTarget(null);
      setNotice(
        err instanceof IdentityApiError
          ? err.message
          : "Gagal menukar kata laluan pangkalan data.",
      );
    } finally {
      setRotating(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setNotice(null);
    try {
      const target = deleteTarget;
      await deleteTenantDatabase(target.id);
      deleteDialogRef.current?.close();
      setDeleteTarget(null);
      setNotice(`Pangkalan data "${target.display_name}" telah dipadam.`);
      await loadData();
    } catch (err) {
      deleteDialogRef.current?.close();
      setDeleteTarget(null);
      setNotice(
        err instanceof IdentityApiError
          ? err.message
          : "Gagal memadam pangkalan data.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <StudioShell title="Pangkalan Data">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-2xl text-sm leading-6 text-[#6B7280]">
            Urus pangkalan data PostgreSQL 18 terurus (GOSME Database Hosting) dengan sambungan TLS PgBouncer
            untuk laman web dan aplikasi luaran anda.
          </p>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0] disabled:opacity-60"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            Muat Semula
          </button>
        </div>

        {notice ? (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-[#D4ECDF] bg-[#EDF7F2] px-4 py-3 text-xs text-[#0F3F30]"
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
              <p className="leading-5">{notice}</p>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notis"
              className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-lg text-[#0B7A5C] hover:bg-white/70"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="space-y-5" aria-busy="true" aria-label="Memuatkan pangkalan data">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="h-36 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
              <div className="h-36 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
            </div>
            <div className="h-56 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
          </div>
        ) : error ? (
          <section className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
              <AlertCircle size={22} aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[#111827]">
              Gagal memuatkan pangkalan data
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6B7280]">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Cuba Semula
            </button>
          </section>
        ) : quota ? (
          <>
            {/* Quota Summary Header */}
            <section
              aria-label="Ringkasan kuota pangkalan data"
              className="grid gap-4 md:grid-cols-2"
            >
              <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <Database size={19} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">Bilangan Pangkalan Data</p>
                      <p className="vw-tabular-nums mt-0.5 text-2xl font-bold text-[#111827]">
                        {quota.used_databases}
                        <span className="ml-1.5 text-sm font-medium text-[#6B7280]">
                          / {quota.max_databases}
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#D4ECDF] bg-[#EDF7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B7A5C]">
                    Pelan {formatPlanLabel(quota.plan_code)}
                  </span>
                </div>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      countPercent >= 100 ? "bg-amber-500" : "bg-[#0B7A5C]"
                    }`}
                    style={{ width: `${Math.max(quota.used_databases > 0 ? countPercent : 0, 0)}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-[#6B7280]">
                  Had sambungan: <strong className="text-[#111827]">{quota.max_connections_per_db}</strong> setiap database
                  {" · "}
                  Akses luaran:{" "}
                  <strong className="text-[#111827]">
                    {quota.allow_external_access ? "Dibenarkan (TLS)" : "Tidak tersedia"}
                  </strong>
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#6B7280]">Storan Pangkalan Data</p>
                    <p className="vw-tabular-nums mt-0.5 text-2xl font-bold text-[#111827]">
                      {formatBytes(quota.used_storage_bytes)}
                      <span className="ml-1.5 text-sm font-medium text-[#6B7280]">
                        / {quota.max_storage_bytes > 0 ? formatBytes(quota.max_storage_bytes) : "0 MB"}
                      </span>
                    </p>
                  </div>
                  <span className="vw-tabular-nums text-sm font-bold text-[#111827]">
                    {quota.usage_percent}%
                  </span>
                </div>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#EFECE4]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      storagePercent >= 95
                        ? "bg-red-600"
                        : storagePercent >= 80
                          ? "bg-amber-500"
                          : "bg-[#0B7A5C]"
                    }`}
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-[#6B7280]">
                  Dikumpulkan secara berkala setiap 15 minit. Backup automatik ke OVHcloud S3 diaktifkan.
                </p>
              </div>
            </section>

            {/* Starter / Zero-Quota Upgrade Banner */}
            {!gdhSupported ? (
              <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-amber-600 shadow-xs">
                      <Lock size={19} aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-amber-950">
                        GOSME Database Hosting tersedia untuk pelan Grow ke atas
                      </h2>
                      <p className="mt-1 max-w-2xl text-xs leading-5 text-amber-900 sm:text-sm">
                        Pelan semasa anda ({formatPlanLabel(quota.plan_code)}) tidak menyertakan kuota PostgreSQL terurus.
                        Naik taraf kepada <strong>Grow</strong> (5 database, 2 GB), <strong>Pro</strong> (10 database, 10 GB)
                        atau <strong>Elite</strong> (25 database, 25 GB).
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/studio/langganan"
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                  >
                    Naik Taraf Pelan
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </section>
            ) : (
              /* Create Database Form */
              <section
                aria-labelledby={`${baseId}-create-title`}
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 id={`${baseId}-create-title`} className="text-base font-bold text-[#111827]">
                      Cipta Pangkalan Data Baharu
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                      Setiap database menerima pengguna owner terasing dan sambungan TLS wajib.
                    </p>
                  </div>
                  {countQuotaReached ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle size={12} aria-hidden="true" />
                      Had database dicapai
                    </span>
                  ) : null}
                </div>

                {createError ? (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800"
                  >
                    <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{createError}</span>
                  </div>
                ) : null}

                <form
                  onSubmit={(e) => void handleCreateDatabase(e)}
                  className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,14rem)_auto] sm:items-end"
                >
                  <div>
                    <label
                      htmlFor={`${baseId}-display-name`}
                      className="mb-1.5 block text-xs font-semibold text-[#374151]"
                    >
                      Nama Paparan Database
                    </label>
                    <input
                      id={`${baseId}-display-name`}
                      name="display_name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      disabled={creating || countQuotaReached}
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        setCreateError(null);
                      }}
                      placeholder="Contoh: Kedai Kopi Inventory"
                      className="h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={`${baseId}-project-id`}
                      className="mb-1.5 block text-xs font-semibold text-[#374151]"
                    >
                      Pautkan ke Laman (Pilihan)
                    </label>
                    <select
                      id={`${baseId}-project-id`}
                      name="project_id"
                      disabled={creating || countQuotaReached}
                      value={selectedProjectId}
                      onChange={(e) => setSelectedProjectId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] px-3 text-sm text-[#111827] focus:border-[#0B7A5C] focus:bg-white focus:outline-none disabled:opacity-60"
                    >
                      <option value="">Tiada pautan projek</option>
                      {projects.map((p) => (
                        <option key={p.project_id} value={p.project_id}>
                          {p.display_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={creating || countQuotaReached}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0B7A5C] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#09644B] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <Plus size={15} aria-hidden="true" />
                    {creating ? "Mencipta…" : "Cipta Database"}
                  </button>
                </form>
              </section>
            )}

            {/* Instances Table */}
            <section
              aria-labelledby={`${baseId}-table-caption`}
              className="overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white"
            >
              <div className="flex items-center justify-between border-b border-[#E5E3DC] px-5 py-4">
                <h2 id={`${baseId}-table-caption`} className="text-base font-bold text-[#111827]">
                  Senarai Pangkalan Data ({instances.length})
                </h2>
                <span className="text-[11px] font-medium text-[#6B7280]">
                  PostgreSQL 18 · TLS Wajib
                </span>
              </div>

              {instances.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#F5F4F0] text-[#6B7280]">
                    <Database size={22} aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-[#111827]">
                    Belum ada pangkalan data dicipta
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-[#6B7280]">
                    {gdhSupported
                      ? "Gunakan borang di atas untuk mencipta pangkalan data PostgreSQL pertama anda."
                      : "Naik taraf pelan anda untuk mula menggunakan GOSME Database Hosting."}
                  </p>
                </div>
              ) : (
                <div
                  tabIndex={0}
                  role="region"
                  aria-labelledby={`${baseId}-table-caption`}
                  className="max-h-[min(560px,75vh)] overflow-auto"
                >
                  <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-[#F9F8F5] text-[11px] uppercase tracking-wider text-[#6B7280]">
                      <tr>
                        <th className="border-b border-[#E5E3DC] px-5 py-3 font-semibold">
                          Nama / Database
                        </th>
                        <th className="border-b border-[#E5E3DC] px-4 py-3 font-semibold">
                          Status
                        </th>
                        <th className="border-b border-[#E5E3DC] px-4 py-3 font-semibold">
                          Saiz &amp; Sambungan
                        </th>
                        <th className="border-b border-[#E5E3DC] px-4 py-3 font-semibold">
                          Pelayan / Dicipta
                        </th>
                        <th className="border-b border-[#E5E3DC] px-5 py-3 text-right font-semibold">
                          Tindakan
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4]">
                      {instances.map((item) => {
                        const st = statusMeta(item.status);
                        const enf = enforcementMeta(item.enforcement_state);
                        return (
                          <tr key={item.id} className="hover:bg-[#FAFAF8]">
                            <th
                              scope="row"
                              className="sticky left-0 bg-white px-5 py-3.5 text-left font-medium text-[#111827]"
                            >
                              <div className="font-semibold text-[#111827]">
                                {item.display_name}
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-[#6B7280]">
                                {item.db_name}
                              </div>
                            </th>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.className}`}
                                >
                                  {st.label}
                                </span>
                                {enf ? (
                                  <span
                                    className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${enf.className}`}
                                  >
                                    {enf.label}
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="vw-tabular-nums px-4 py-3.5 text-[#374151]">
                              <div className="font-semibold text-[#111827]">
                                {formatBytes(item.last_size_bytes)}
                              </div>
                              <div className="text-[11px] text-[#6B7280]">
                                {item.active_connections} sambungan aktif
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              <div>{item.server?.code ?? "gdh-pg"} (PG {item.engine_version})</div>
                              <div className="text-[11px] text-[#6B7280]">
                                {formatMalayDate(item.created_at)}
                              </div>
                            </td>
                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={credLoadingId === item.id}
                                  onClick={() => void handleOpenCredentials(item)}
                                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#D4ECDF] bg-[#EDF7F2] px-2.5 text-[11px] font-semibold text-[#0B7A5C] transition-colors hover:bg-[#DCF0E6] disabled:opacity-50"
                                >
                                  <KeyRound size={13} aria-hidden="true" />
                                  {credLoadingId === item.id ? "Memuat…" : "Kredential"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRotateTarget(item)}
                                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#E5E3DC] bg-white px-2.5 text-[11px] font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                                >
                                  <RotateCcw size={13} aria-hidden="true" />
                                  Tukar Kata Laluan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-50"
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  Padam
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>

      {/* Native Modal: Credentials & Connection Strings */}
      <dialog
        ref={credDialogRef}
        aria-labelledby={`${baseId}-cred-title`}
        onClose={() => {
          const dialog = credDialogRef.current;
          if (dialog) dialog.returnValue = "";
          setCredTarget(null);
          setShowPassword(false);
        }}
        className="m-auto w-[min(calc(100vw-2rem),38rem)] rounded-2xl border border-[#E5E3DC] bg-white p-0 text-[#111827] shadow-2xl"
      >
        {credTarget ? (
          <div className="space-y-5 p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 id={`${baseId}-cred-title`} className="text-lg font-bold text-[#111827]">
                  {credTarget.heading}
                </h1>
                <p className="mt-1 text-xs text-[#6B7280]">
                  Simpan maklumat ini dengan selamat. Semua sambungan luaran menggunakan TLS wajib (<code>sslmode=require</code>).
                </p>
              </div>
              <form method="dialog">
                <button
                  value="close"
                  aria-label="Tutup dialog kredential"
                  className="grid size-8 cursor-pointer place-items-center rounded-lg border border-[#E5E3DC] text-[#6B7280] hover:bg-[#F5F4F0] hover:text-[#111827]"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </form>
            </div>

            <dl className="grid gap-3 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-[#6B7280]">Host Awam</dt>
                <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono font-semibold text-[#111827]">
                  <span className="truncate">{credTarget.connection.host}</span>
                  <CopyValueButton value={credTarget.connection.host} label="Salin host awam" />
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Nama Database</dt>
                <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono font-semibold text-[#111827]">
                  <span className="truncate">{credTarget.connection.database}</span>
                  <CopyValueButton value={credTarget.connection.database} label="Salin nama database" />
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Pengguna (Username)</dt>
                <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono font-semibold text-[#111827]">
                  <span className="truncate">{credTarget.connection.username}</span>
                  <CopyValueButton value={credTarget.connection.username} label="Salin nama pengguna" />
                </dd>
              </div>
              <div>
                <dt className="text-[#6B7280]">Kata Laluan</dt>
                <dd className="mt-0.5 flex items-center justify-between gap-2 font-mono font-semibold text-[#111827]">
                  <span className="truncate">
                    {showPassword ? credTarget.connection.password : "••••••••••••••••••••"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Sembunyikan kata laluan" : "Tunjukkan kata laluan"}
                      className="inline-flex min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5E3DC] bg-white text-[#374151] hover:bg-[#F5F4F0]"
                    >
                      {showPassword ? (
                        <EyeOff size={14} aria-hidden="true" />
                      ) : (
                        <Eye size={14} aria-hidden="true" />
                      )}
                    </button>
                    <CopyValueButton value={credTarget.connection.password} label="Salin kata laluan" />
                  </span>
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#111827]">
                    Transaction Pool (Lalai · Port {credTarget.connection.port_transaction} TLS)
                  </p>
                  <CopyValueButton
                    value={credTarget.connection.connection_string_transaction}
                    label="Salin connection string transaction pool"
                  />
                </div>
                <pre className="overflow-x-auto rounded-xl border border-[#E5E3DC] bg-[#111827] px-3.5 py-2.5 font-mono text-[11px] leading-5 text-[#E5E7EB]">
                  {showPassword
                    ? credTarget.connection.connection_string_transaction
                    : credTarget.connection.connection_string_transaction.replace(
                        encodeURIComponent(credTarget.connection.password),
                        "********",
                      )}
                </pre>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#111827]">
                    Session Pool (Migrasi / Prisma · Port {credTarget.connection.port_session} TLS)
                  </p>
                  <CopyValueButton
                    value={credTarget.connection.connection_string_session}
                    label="Salin connection string session pool"
                  />
                </div>
                <pre className="overflow-x-auto rounded-xl border border-[#E5E3DC] bg-[#111827] px-3.5 py-2.5 font-mono text-[11px] leading-5 text-[#E5E7EB]">
                  {showPassword
                    ? credTarget.connection.connection_string_session
                    : credTarget.connection.connection_string_session.replace(
                        encodeURIComponent(credTarget.connection.password),
                        "********",
                      )}
                </pre>
              </div>
            </div>

            <form method="dialog" className="flex justify-end pt-1">
              <button
                value="done"
                autoFocus
                className="min-h-10 cursor-pointer rounded-xl bg-[#0B7A5C] px-5 text-xs font-semibold text-white hover:bg-[#09644B]"
              >
                Selesai
              </button>
            </form>
          </div>
        ) : null}
      </dialog>

      {/* Native Modal: Confirm Rotate Password */}
      <dialog
        ref={rotateDialogRef}
        aria-labelledby={`${baseId}-rotate-title`}
        onClose={() => {
          const dialog = rotateDialogRef.current;
          if (dialog) dialog.returnValue = "";
          setRotateTarget(null);
        }}
        className="m-auto w-[min(calc(100vw-2rem),28rem)] rounded-2xl border border-[#E5E3DC] bg-white p-0 text-[#111827] shadow-2xl"
      >
        {rotateTarget ? (
          <div className="space-y-4 p-6">
            <h1 id={`${baseId}-rotate-title`} className="text-lg font-bold text-[#111827]">
              Tukar Kata Laluan Database?
            </h1>
            <p className="text-xs leading-5 text-[#4B5563]">
              Kata laluan lama untuk <strong className="text-[#111827]">{rotateTarget.display_name}</strong>{" "}
              (<code className="font-mono">{rotateTarget.db_name}</code>) akan dibatalkan serta-merta.
              Aplikasi yang menggunakan sambungan lama perlu dikemas kini dengan kata laluan baharu.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <form method="dialog">
                <button
                  value="cancel"
                  autoFocus
                  disabled={rotating}
                  className="min-h-9 cursor-pointer rounded-xl border border-[#E5E3DC] bg-white px-4 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0] disabled:opacity-50"
                >
                  Batal
                </button>
              </form>
              <button
                type="button"
                disabled={rotating}
                onClick={() => void handleConfirmRotate()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                <RotateCcw size={13} aria-hidden="true" />
                {rotating ? "Menukar…" : "Ya, Tukar Kata Laluan"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>

      {/* Native Modal: Confirm Delete Database */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby={`${baseId}-delete-title`}
        onClose={() => {
          const dialog = deleteDialogRef.current;
          if (dialog) dialog.returnValue = "";
          setDeleteTarget(null);
        }}
        className="m-auto w-[min(calc(100vw-2rem),28rem)] rounded-2xl border border-red-200 bg-white p-0 text-[#111827] shadow-2xl"
      >
        {deleteTarget ? (
          <div className="space-y-4 p-6">
            <h1 id={`${baseId}-delete-title`} className="text-lg font-bold text-red-900">
              Padam Pangkalan Data Ini?
            </h1>
            <p className="text-xs leading-5 text-[#4B5563]">
              Tindakan ini akan memadam pangkalan data{" "}
              <strong className="text-[#111827]">{deleteTarget.display_name}</strong>{" "}
              (<code className="font-mono">{deleteTarget.db_name}</code>) serta membatalkan semua kredential aktif.
              Tindakan ini tidak boleh diundur.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <form method="dialog">
                <button
                  value="cancel"
                  autoFocus
                  disabled={deleting}
                  className="min-h-9 cursor-pointer rounded-xl border border-[#E5E3DC] bg-white px-4 text-xs font-semibold text-[#374151] hover:bg-[#F5F4F0] disabled:opacity-50"
                >
                  Batal
                </button>
              </form>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-red-600 px-4 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 size={13} aria-hidden="true" />
                {deleting ? "Memadam…" : "Ya, Padam Database"}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </StudioShell>
  );
}
