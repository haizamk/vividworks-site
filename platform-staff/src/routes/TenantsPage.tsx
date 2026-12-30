// pragma: allowlist secret
import {
  ArrowLeft,
  ArrowUpDown,
  Ban,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  History,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import {
  AccessDeniedState,
  ActionMenu,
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
import { platformStaffApi } from "@/lib/platformStaffApi";
import { hasPermission, isSuperAdmin } from "@/lib/platformStaffPermissions";
import type { ApiError, PaginationMeta } from "@/lib/platformStaffTypes";
import {
  CreateBusinessAccountDialog,
  type CreatedBusinessAccount,
} from "./CreateBusinessAccountDialog";
import { ChangePlanDialog, formatPlanBadgeLabel, planBadgeClassName } from "./ChangePlanDialog";

type AccountStatus = "active" | "suspended" | "closed";

type DeletionEligibility = {
  can_delete: boolean;
  can_force_delete?: boolean;
  blocking_reasons: string[];
  force_blocking_reasons?: string[];
  counts: {
    projects: number;
    site_publications: number;
    site_releases: number;
    subscriptions: number;
    billing_checkout_sessions: number;
    billing_recurring_consents: number;
    support_tickets: number;
    hosting_usage: number;
    media_assets: number;
    active_generations?: number;
  };
};

type ActiveSubscriptionSummary = {
  id: string;
  plan_code: string;
  status: string;
  payment_provider: string | null;
  provider_subscription_id?: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

type BusinessAccountRow = {
  id: string;
  name: string;
  slug: string;
  status: string;
  created_at?: string | null;
  updated_at?: string | null;
  membership_count?: number;
  active_plan_code?: string | null;
  active_subscription?: ActiveSubscriptionSummary | null;
  owner?: {
    id: string;
    name: string | null;
    email: string;
    account_status: string;
  } | null;
  websites_count?: number | null;
  published_websites_count?: number | null;
  last_activity_at?: string | null;
};

type MemberRow = {
  id: string;
  user_id: string;
  name: string | null;
  email: string | null;
  account_status: string;
  email_verified?: boolean;
  role: string;
  joined_at: string | null;
};

type WebsiteRow = {
  project_id: string;
  display_name: string;
  publication_status: "published" | "unpublished" | "draft";
  public_url: string | null;
  created_at: string | null;
};

type ActivityRow = {
  id: string;
  action: string;
  actor_name: string | null;
  actor_email: string | null;
  previous_status: string | null;
  new_status: string | null;
  reason: string | null;
  created_at: string | null;
};

type BusinessAccountDetail = BusinessAccountRow & {
  members?: MemberRow[];
  websites?: WebsiteRow[] | null;
  recent_activity?: ActivityRow[];
  deletion_eligibility: DeletionEligibility;
};

type SortOption = "created_at:desc" | "created_at:asc" | "name:asc" | "status:asc";

const ACTIVITY_LABELS: Record<string, string> = {
  "tenant.created": "Akaun Perniagaan dicipta",
  "tenant.updated": "Maklumat Akaun Perniagaan dikemas kini",
  "tenant.status_changed": "Status Akaun Perniagaan diubah",
  "tenant.deleted": "Akaun Perniagaan dipadam kekal",
  "billing.subscription_adjusted": "Pelan langganan dilaraskan secara manual",
  "support.tenant.viewed": "Butiran dilihat oleh Sokongan",
};

const ROLE_LABELS: Record<string, string> = {
  owner: "Pemilik",
  admin: "Pentadbir",
  member: "Ahli",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Aktif",
  suspended: "Digantung",
  closed: "Ditutup",
};

function formatActivityLabel(action: string): string {
  return ACTIVITY_LABELS[action] ?? action.replaceAll(".", " ");
}

function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role.toLowerCase()] ?? role;
}

function formatAccountStatusLabel(status: string): string {
  return STATUS_LABELS[status.toLowerCase()] ?? status;
}

export function TenantsPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();

  const canView = hasPermission(me, "tenants.view");
  const canManage = hasPermission(me, "tenants.manage");
  const canDelete = isSuperAdmin(me);
  const staffId = me?.staff.id ?? "";

  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("created_at:desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<BusinessAccountRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{ row: BusinessAccountRow; nextStatus: AccountStatus } | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [deleteCheckLoadingId, setDeleteCheckLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ row: BusinessAccountRow; eligibility: DeletionEligibility } | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const [sortField, sortDir] = useMemo(() => {
    const [field, dir] = sortOption.split(":");
    return [field || "created_at", dir === "asc" ? "asc" : "desc"] as const;
  }, [sortOption]);

  const loadAccounts = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<BusinessAccountRow>("/tenants", {
        per_page: 20,
        page,
        q: debouncedQuery || undefined,
        status: statusFilter || undefined,
        sort: sortField,
        dir: sortDir,
      });
      setRows(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [canView, debouncedQuery, page, sortDir, sortField, statusFilter]);

  useEffect(() => {
    if (!staffId && !canView) return;
    void loadAccounts();
  }, [loadAccounts, staffId, canView]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || statusFilter || sortOption !== "created_at:desc",
  );

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setStatusFilter("");
    setSortOption("created_at:desc");
    setPage(1);
  };

  const handleCreated = (account: CreatedBusinessAccount) => {
    setCreateOpen(false);
    pushToast({
      tone: "success",
      title: "Akaun Perniagaan berjaya ditambah",
      description: `"${account.name}" telah diwujudkan tanpa mengubah rekod langganan.`,
    });
    setPage(1);
    void loadAccounts();
  };

  const confirmStatusChange = async () => {
    if (!statusTarget) return;
    setStatusSubmitting(true);
    try {
      await platformStaffApi.patch(`/tenants/${statusTarget.row.id}`, {
        status: statusTarget.nextStatus,
        reason: `Status ditukar kepada ${formatAccountStatusLabel(statusTarget.nextStatus)} melalui konsol admin`,
      });
      pushToast({
        tone: statusTarget.nextStatus === "active" ? "success" : "warning",
        title: "Status Akaun Perniagaan dikemas kini",
        description: `"${statusTarget.row.name}" kini berstatus ${formatAccountStatusLabel(statusTarget.nextStatus)}.`,
      });
      setStatusTarget(null);
      await loadAccounts();
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Tindakan gagal",
        description: (e as ApiError).message,
      });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const openDeleteFlow = useCallback(
    async (row: BusinessAccountRow) => {
      setDeleteCheckLoadingId(row.id);
      try {
        const res = await platformStaffApi.get<{ data: BusinessAccountDetail }>(`/tenants/${row.id}`);
        setDeleteTarget({ row, eligibility: res.data.deletion_eligibility });
      } catch (e) {
        pushToast({
          tone: "error",
          title: "Gagal menyemak syarat pemadaman",
          description: (e as ApiError).message,
        });
      } finally {
        setDeleteCheckLoadingId(null);
      }
    },
    [pushToast],
  );

  const confirmSafeDelete = async (reason?: string) => {
    if (!deleteTarget) return;
    const isForce = !deleteTarget.eligibility.can_delete && Boolean(deleteTarget.eligibility.can_force_delete);
    if (!deleteTarget.eligibility.can_delete && !isForce) return;
    setDeleteSubmitting(true);
    try {
      await platformStaffApi.delete(`/tenants/${deleteTarget.row.id}`, {
        ...(isForce ? { force: true } : {}),
        reason:
          reason && reason.trim().length > 0
            ? reason.trim()
            : isForce
              ? "Pemadaman paksa Super Admin melalui konsol admin GOSME"
              : "Pemadaman kekal selamat melalui konsol admin GOSME",
      });
      pushToast({
        tone: "success",
        title: isForce ? "Akaun Perniagaan dipadam paksa" : "Akaun Perniagaan dipadam kekal",
        description: `"${deleteTarget.row.name}" dipadam. Akaun pelanggan kekal utuh.`,
      });
      setDeleteTarget(null);
      await loadAccounts();
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Pemadaman disekat",
        description: (e as ApiError).message,
      });
      setDeleteTarget(null);
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const columns = useMemo<DataTableColumn<BusinessAccountRow>[]>(
    () => [
      {
        key: "account",
        header: "Akaun Perniagaan",
        render: (row) => (
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
            >
              <Building2 size={16} />
            </span>
            <div className="min-w-0">
              <Link
                to={`/tenants/${row.id}`}
                className="block truncate font-semibold text-slate-100 transition-colors hover:text-emerald-300"
              >
                {row.name}
              </Link>
              <p className="truncate font-mono text-[11px] text-slate-500">{row.slug}</p>
            </div>
          </div>
        ),
      },
      {
        key: "owner",
        header: "Pemilik / Pelanggan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (row) =>
          row.owner ? (
            <div className="min-w-0">
              <Link
                to={`/users/${row.owner.id}`}
                className="block truncate text-xs font-semibold text-slate-200 hover:text-emerald-300"
              >
                {row.owner.name?.trim() || row.owner.email}
              </Link>
              <p className="truncate text-[11px] text-slate-400">{row.owner.email}</p>
            </div>
          ) : (
            <span className="text-xs text-slate-500">Tiada pemilik</span>
          ),
      },
      {
        key: "plan",
        header: "Pelan",
        headerClassName: "hidden md:table-cell",
        cellClassName: "hidden md:table-cell",
        render: (row) => (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${planBadgeClassName(row.active_plan_code)}`}
          >
            {formatPlanBadgeLabel(row.active_plan_code)}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => (
          <StatusBadge
            status={row.status}
            label={formatAccountStatusLabel(row.status)}
            category="account"
            size="sm"
          />
        ),
      },
      {
        key: "websites",
        header: "Laman Web",
        headerClassName: "hidden md:table-cell",
        cellClassName: "hidden md:table-cell",
        render: (row) => {
          if (row.websites_count === null || row.websites_count === undefined) {
            return <span className="text-xs text-slate-500">—</span>;
          }
          const pub = row.published_websites_count ?? 0;
          if (row.websites_count === 0) {
            return <span className="text-xs text-slate-500">0 laman</span>;
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="vw-tabular-nums text-xs font-semibold text-slate-200">
                {row.websites_count} laman
              </span>
              {pub > 0 ? (
                <StatusBadge status="published" category="publication" size="sm" label={`${pub} Terbit`} />
              ) : null}
            </div>
          );
        },
      },
      {
        key: "dates",
        header: "Tarikh",
        headerClassName: "hidden xl:table-cell",
        cellClassName: "hidden xl:table-cell",
        render: (row) => (
          <div className="space-y-0.5 whitespace-nowrap">
            <p className="vw-tabular-nums text-xs text-slate-200">{formatDateTime(row.created_at ?? null)}</p>
            <p className="text-[11px] text-slate-500">
              {row.last_activity_at
                ? `Aktiviti: ${formatDateTime(row.last_activity_at)}`
                : "Tiada log aktiviti"}
            </p>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (row) => (
          <ActionMenu
            triggerLabel={`Tindakan untuk ${row.name}`}
            items={[
              {
                id: "view",
                label: "Lihat Butiran",
                icon: <Eye size={14} />,
                to: `/tenants/${row.id}`,
              },
              {
                id: "owner",
                label: "Lihat Pelanggan",
                icon: <UserIcon size={14} />,
                to: row.owner ? `/users/${row.owner.id}` : undefined,
                hidden: !row.owner,
              },
              {
                id: "activate",
                label: "Aktifkan Akaun",
                icon: <PlayCircle size={14} />,
                hidden: !canManage || row.status === "active",
                onSelect: () => setStatusTarget({ row, nextStatus: "active" }),
              },
              {
                id: "suspend",
                label: "Gantung Akaun",
                icon: <PauseCircle size={14} />,
                hidden: !canManage || row.status === "suspended",
                onSelect: () => setStatusTarget({ row, nextStatus: "suspended" }),
              },
              {
                id: "close",
                label: "Tutup Akaun",
                icon: <Ban size={14} />,
                hidden: !canManage || row.status === "closed",
                onSelect: () => setStatusTarget({ row, nextStatus: "closed" }),
              },
              {
                id: "delete",
                label: deleteCheckLoadingId === row.id ? "Menyemak syarat…" : "Padam Akaun",
                icon: <Trash2 size={14} />,
                tone: "danger",
                separatorBefore: true,
                disabled: deleteCheckLoadingId === row.id,
                hidden: !canDelete,
                onSelect: () => void openDeleteFlow(row),
              },
            ]}
          />
        ),
      },
    ],
    [canDelete, canManage, deleteCheckLoadingId, openDeleteFlow],
  );

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Akaun Perniagaan"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat senarai Akaun Perniagaan."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.1em] text-emerald-300/90 uppercase">
            Pengurusan Akaun Perniagaan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">
            Akaun Perniagaan
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Urus profil Akaun Perniagaan pelanggan, pemilik, status operasi dan laman web berkaitan.
          </p>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadAccounts()}
            disabled={loading}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/35 hover:bg-slate-800/80 disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
            <span>Muat Semula</span>
          </button>

          {canManage ? (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-emerald-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Tambah Akaun</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <label className="relative block min-w-0 md:col-span-2">
            <span className="sr-only">Cari nama akaun, slug atau pelanggan</span>
            <Search
              size={15}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Cari akaun, slug atau pelanggan…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Akaun Perniagaan</span>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="suspended">Digantung</option>
              <option value="closed">Ditutup</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Susun Senarai</span>
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as SortOption);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="created_at:desc">Susun: Terbaharu</option>
              <option value="created_at:asc">Susun: Terlama</option>
              <option value="name:asc">Susun: Nama (A–Z)</option>
              <option value="status:asc">Susun: Status</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-3">
          {meta ? (
            <span className="vw-tabular-nums text-xs text-slate-400">
              {meta.total} Akaun Perniagaan ditemui
            </span>
          ) : (
            <span />
          )}

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-cyan-300 transition-colors hover:text-cyan-200"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Tetapkan Semula</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Table / Mobile Cards */}
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadAccounts()}
        pagination={meta}
        onPageChange={setPage}
        caption="Senarai Akaun Perniagaan GOSME"
        emptyTitle="Tiada Akaun Perniagaan ditemui"
        emptyDescription="Tiada rekod sepadan dengan carian atau penapis semasa."
        renderMobileCard={(row) => (
          <div className="min-w-0 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
                >
                  <Building2 size={16} />
                </span>
                <div className="min-w-0">
                  <Link
                    to={`/tenants/${row.id}`}
                    className="block truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                  >
                    {row.name}
                  </Link>
                  <p className="truncate font-mono text-[11px] text-slate-500">{row.slug}</p>
                </div>
              </div>
              <ActionMenu
                triggerLabel={`Tindakan untuk ${row.name}`}
                items={[
                  { id: "view", label: "Lihat Butiran", icon: <Eye size={14} />, to: `/tenants/${row.id}` },
                  {
                    id: "activate",
                    label: "Aktifkan Akaun",
                    icon: <PlayCircle size={14} />,
                    hidden: !canManage || row.status === "active",
                    onSelect: () => setStatusTarget({ row, nextStatus: "active" }),
                  },
                  {
                    id: "suspend",
                    label: "Gantung Akaun",
                    icon: <PauseCircle size={14} />,
                    hidden: !canManage || row.status === "suspended",
                    onSelect: () => setStatusTarget({ row, nextStatus: "suspended" }),
                  },
                  {
                    id: "delete",
                    label: "Padam Akaun",
                    icon: <Trash2 size={14} />,
                    tone: "danger",
                    separatorBefore: true,
                    hidden: !canDelete,
                    onSelect: () => void openDeleteFlow(row),
                  },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                status={row.status}
                label={formatAccountStatusLabel(row.status)}
                category="account"
                size="sm"
              />
              {row.websites_count !== null && row.websites_count !== undefined ? (
                <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-2 py-0.5 text-[11px] text-slate-300">
                  {row.websites_count} laman web
                </span>
              ) : null}
            </div>

            <div className="flex items-center justify-between border-t border-slate-400/10 pt-2 text-xs">
              <span className="truncate text-slate-400">
                {row.owner ? row.owner.name?.trim() || row.owner.email : "Tiada pemilik"}
              </span>
              <Link to={`/tenants/${row.id}`} className="shrink-0 font-semibold text-emerald-300 hover:text-emerald-200">
                Butiran →
              </Link>
            </div>
          </div>
        )}
      />

      <CreateBusinessAccountDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        tone={statusTarget?.nextStatus === "active" ? "primary" : statusTarget?.nextStatus === "closed" ? "danger" : "warning"}
        title={
          statusTarget?.nextStatus === "active"
            ? "Aktifkan Akaun Perniagaan"
            : statusTarget?.nextStatus === "closed"
              ? "Tutup Akaun Perniagaan"
              : "Gantung Akaun Perniagaan"
        }
        description={`Tukar status Akaun Perniagaan "${statusTarget?.row.name ?? ""}" kepada ${formatAccountStatusLabel(statusTarget?.nextStatus ?? "")}?`}
        consequences={[
          "Status akaun pelanggan (log masuk) dan penerbitan laman web kekal berasingan dan tidak berubah.",
          "Tindakan ini akan direkodkan dalam log audit pentadbir.",
        ]}
        confirmLabel={`Sahkan: ${formatAccountStatusLabel(statusTarget?.nextStatus ?? "")}`}
        loading={statusSubmitting}
        onConfirm={() => void confirmStatusChange()}
        onCancel={() => {
          if (!statusSubmitting) setStatusTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        tone={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? "danger"
            : "warning"
        }
        title={
          deleteTarget?.eligibility.can_delete
            ? "Padam Akaun Perniagaan Secara Kekal"
            : deleteTarget?.eligibility.can_force_delete
              ? "Padam Paksa Akaun Perniagaan (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          deleteTarget?.eligibility.can_delete
            ? `Akaun Perniagaan "${deleteTarget.row.name}" akan dipadam secara kekal. Akaun pelanggan dalam sistem kekal utuh.`
            : deleteTarget?.eligibility.can_force_delete
              ? `Akaun Perniagaan "${deleteTarget.row.name}" mempunyai projek/langganan berkaitan. Sebagai Super Admin, semua data perniagaan ini akan dipadam kekal sementara akaun log masuk pelanggan dikekalkan.`
              : `Akaun Perniagaan "${deleteTarget?.row.name ?? ""}" tidak boleh dipadam kerana kebergantungan berikut masih wujud.`
        }
        consequences={
          deleteTarget?.eligibility.can_delete
            ? [
                "Tiada laman web, penerbitan, keluaran, langganan, rekod bil, tiket atau penggunaan hosting.",
                "Akaun pelanggan tidak akan dipadam. Tindakan ini direkodkan dalam log audit.",
              ]
            : deleteTarget?.eligibility.can_force_delete
              ? [
                  ...deleteTarget.eligibility.blocking_reasons,
                  "Semua projek, penerbitan, keluaran, langganan dan tiket di bawah Akaun Perniagaan ini akan dipadam kekal.",
                  "Akaun log masuk pelanggan dikekalkan.",
                ]
              : [
                  ...(deleteTarget?.eligibility.force_blocking_reasons ??
                    deleteTarget?.eligibility.blocking_reasons ??
                    []),
                  "Sila gantung akaun sebagai tindakan alternatif yang selamat.",
                ]
        }
        requireConfirmText={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? deleteTarget.row.name
            : undefined
        }
        requireReason={
          !deleteTarget?.eligibility.can_delete &&
          Boolean(deleteTarget?.eligibility.can_force_delete)
        }
        confirmLabel={
          deleteTarget?.eligibility.can_delete
            ? "Padam Kekal"
            : deleteTarget?.eligibility.can_force_delete
              ? "Padam Paksa Kekal"
              : deleteTarget?.row.status === "active"
                ? "Gantung Sebaliknya"
                : "Faham"
        }
        cancelLabel={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? "Batal"
            : "Tutup"
        }
        loading={deleteSubmitting}
        onConfirm={(reason) => {
          if (!deleteTarget) return;
          if (deleteTarget.eligibility.can_delete || deleteTarget.eligibility.can_force_delete) {
            void confirmSafeDelete(reason);
          } else if (deleteTarget.row.status === "active") {
            const target = deleteTarget.row;
            setDeleteTarget(null);
            setStatusTarget({ row: target, nextStatus: "suspended" });
          } else {
            setDeleteTarget(null);
          }
        }}
        onCancel={() => {
          if (!deleteSubmitting) setDeleteTarget(null);
        }}
      />
    </div>
  );
}

export function TenantDetailPage() {
  const { tenantId } = useParams();
  const navigate = useNavigate();
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();

  const canView = hasPermission(me, "tenants.view");
  const canManage = hasPermission(me, "tenants.manage");
  const canManageSubscriptions = hasPermission(me, "subscriptions.manage");
  const canDelete = isSuperAdmin(me);

  const [data, setData] = useState<BusinessAccountDetail | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [nextStatus, setNextStatus] = useState<AccountStatus | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [changePlanOpen, setChangePlanOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!tenantId || !canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{ data: BusinessAccountDetail }>(`/tenants/${tenantId}`);
      setData(res.data);
      setName(res.data.name ?? "");
      setSlug(res.data.slug ?? "");
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [canView, tenantId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Butiran Akaun Perniagaan"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat butiran Akaun Perniagaan ini."
      />
    );
  }

  if (loading && !data) {
    return <LoadingSkeleton variant="page" label="Memuatkan butiran Akaun Perniagaan…" />;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link
          to="/tenants"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Akaun Perniagaan</span>
        </Link>
        <ErrorState message={error} onRetry={() => void loadDetail()} />
      </div>
    );
  }

  if (!data) return null;

  const members = data.members ?? [];
  const websites = data.websites;
  const recentActivity = data.recent_activity ?? [];
  const eligibility = data.deletion_eligibility;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId || !name.trim()) return;
    setSaving(true);
    try {
      await platformStaffApi.patch(`/tenants/${tenantId}`, {
        name: name.trim(),
        slug: slug.trim(),
      });
      pushToast({
        tone: "success",
        title: "Maklumat dikemas kini",
        description: "Nama dan slug Akaun Perniagaan berjaya disimpan.",
      });
      await loadDetail();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal menyimpan perubahan",
        description: (err as ApiError).message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusConfirm = async () => {
    if (!tenantId || !nextStatus) return;
    setStatusSubmitting(true);
    try {
      await platformStaffApi.patch(`/tenants/${tenantId}`, {
        status: nextStatus,
        reason: `Status ditukar kepada ${formatAccountStatusLabel(nextStatus)} melalui butiran akaun`,
      });
      pushToast({
        tone: nextStatus === "active" ? "success" : "warning",
        title: "Status dikemas kini",
        description: `"${data.name}" kini berstatus ${formatAccountStatusLabel(nextStatus)}.`,
      });
      setNextStatus(null);
      await loadDetail();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Tindakan gagal",
        description: (err as ApiError).message,
      });
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleSafeDeleteConfirm = async (reason?: string) => {
    if (!tenantId) return;
    const isForce = !eligibility.can_delete && Boolean(eligibility.can_force_delete);
    if (!eligibility.can_delete && !isForce) return;
    setDeleteSubmitting(true);
    try {
      await platformStaffApi.delete(`/tenants/${tenantId}`, {
        ...(isForce ? { force: true } : {}),
        reason:
          reason && reason.trim().length > 0
            ? reason.trim()
            : isForce
              ? "Pemadaman paksa Super Admin melalui butiran Akaun Perniagaan"
              : "Pemadaman kekal selamat melalui butiran Akaun Perniagaan",
      });
      pushToast({
        tone: "success",
        title: isForce ? "Akaun Perniagaan dipadam paksa" : "Akaun Perniagaan dipadam kekal",
        description: `"${data.name}" dipadam. Akaun pelanggan kekal utuh.`,
      });
      navigate("/tenants");
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Pemadaman disekat",
        description: (err as ApiError).message,
      });
      setDeleteOpen(false);
      await loadDetail();
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/tenants"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Akaun Perniagaan</span>
        </Link>
        <button
          type="button"
          onClick={() => void loadDetail()}
          disabled={loading}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800/80 disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          <span>Muat Semula</span>
        </button>
      </div>

      {/* Hero Summary */}
      <section className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              aria-hidden="true"
              className="grid size-14 shrink-0 place-items-center rounded-2xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
            >
              <Building2 size={24} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-slate-50 sm:text-2xl">{data.name}</h1>
              <p className="mt-1 font-mono text-sm text-slate-400">{data.slug}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge
                  status={data.status}
                  label={formatAccountStatusLabel(data.status)}
                  category="account"
                />
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${planBadgeClassName(data.active_plan_code)}`}
                >
                  Pelan {formatPlanBadgeLabel(data.active_plan_code)}
                </span>
                <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
                  {members.length} Ahli
                </span>
                {Array.isArray(websites) ? (
                  <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
                    {websites.length} Laman Web
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canManageSubscriptions ? (
              <button
                type="button"
                onClick={() => setChangePlanOpen(true)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                <ArrowUpDown size={15} aria-hidden="true" />
                <span>Naik / Turun Taraf Pelan</span>
              </button>
            ) : null}
            {canManage ? (
              <>
                {data.status !== "active" ? (
                  <button
                    type="button"
                    onClick={() => setNextStatus("active")}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <PlayCircle size={15} aria-hidden="true" />
                    <span>Aktifkan</span>
                  </button>
                ) : null}
                {data.status !== "suspended" ? (
                  <button
                    type="button"
                    onClick={() => setNextStatus("suspended")}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                  >
                    <PauseCircle size={15} aria-hidden="true" />
                    <span>Gantung</span>
                  </button>
                ) : null}
                {data.status !== "closed" ? (
                  <button
                    type="button"
                    onClick={() => setNextStatus("closed")}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-400/25 bg-[#0B1324] px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
                  >
                    <Ban size={15} aria-hidden="true" />
                    <span>Tutup</span>
                  </button>
                ) : null}
                {canDelete ? (
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Padam Kekal</span>
                  </button>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Card 1: Info & Edit */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <h2 className="text-sm font-semibold text-slate-100">Maklumat Akaun Perniagaan</h2>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">ID Akaun</dt>
              <dd className="mt-1 break-all font-mono text-slate-200">{data.id}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Tarikh Diwujudkan</dt>
              <dd className="vw-tabular-nums mt-1 text-slate-200">{formatDateTime(data.created_at ?? null)}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Pelan &amp; Langganan Semasa</dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-slate-200">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-semibold ${planBadgeClassName(data.active_plan_code)}`}
                >
                  {formatPlanBadgeLabel(data.active_plan_code)}
                </span>
                {data.active_subscription?.payment_provider ? (
                  <span className="text-[11px] text-slate-400">
                    ({data.active_subscription.payment_provider === "manual_admin"
                      ? "Manual Admin"
                      : data.active_subscription.payment_provider})
                  </span>
                ) : null}
              </dd>
              {data.active_subscription?.ends_at ? (
                <dd className="vw-tabular-nums mt-1 text-[11px] text-slate-400">
                  Tamat: {formatDateTime(data.active_subscription.ends_at)}
                </dd>
              ) : null}
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Kemas Kini Terakhir</dt>
              <dd className="vw-tabular-nums mt-1 text-slate-200">{formatDateTime(data.updated_at ?? data.created_at ?? null)}</dd>
            </div>
          </dl>

          {canManage ? (
            <form onSubmit={(e) => void handleSaveProfile(e)} className="mt-5 space-y-3 border-t border-slate-400/15 pt-4">
              <label className="block text-xs font-medium text-slate-300">
                Nama Akaun Perniagaan
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-slate-300">
                Slug Pengecam
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 font-mono text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={saving || !name.trim() || !slug.trim()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                <Save size={14} aria-hidden="true" />
                <span>{saving ? "Menyimpan…" : "Simpan Perubahan"}</span>
              </button>
            </form>
          ) : null}
        </section>

        {/* Card 2: Owner & Members */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">Pemilik & Ahli Akaun</h2>
            </div>
            <span className="vw-tabular-nums rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
              {members.length} rekod
            </span>
          </div>

          {members.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Ahli Akaun"
                description="Tiada pelanggan dikaitkan dengan Akaun Perniagaan ini."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/users/${m.user_id}`}
                        className="truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                      >
                        {m.name?.trim() || m.email || m.user_id}
                      </Link>
                      <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                        {formatRoleLabel(m.role)}
                      </span>
                      <StatusBadge
                        status={m.account_status}
                        category="account"
                        size="sm"
                        label={`Pelanggan: ${m.account_status === "active" ? "Aktif" : "Digantung"}`}
                      />
                    </div>
                    <p className="mt-1 break-all text-xs text-slate-400">
                      {m.email ?? "—"}
                      {m.joined_at ? ` · Sertai: ${formatDateTime(m.joined_at)}` : ""}
                    </p>
                  </div>

                  <Link
                    to={`/users/${m.user_id}`}
                    className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:border-emerald-400/40 hover:bg-emerald-500/10"
                  >
                    Lihat Pelanggan →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Card 3: Websites */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe size={16} className="text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">Laman Web Berkaitan</h2>
            </div>
            <Link
              to={`/projects?tenantId=${data.id}`}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
            >
              Lihat Semua di Laman Web →
            </Link>
          </div>

          {websites === null || websites === undefined ? (
            <p className="mt-4 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs text-slate-400">
              Peranan anda tidak mempunyai kebenaran untuk melihat senarai Laman Web.
            </p>
          ) : websites.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Laman Web"
                description="Belum ada laman web dibina di bawah Akaun Perniagaan ini."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {websites.map((w) => (
                <div
                  key={w.project_id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/projects/${w.project_id}`}
                        className="truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                      >
                        {w.display_name || w.project_id}
                      </Link>
                      <StatusBadge
                        status={w.publication_status === "unpublished" ? "suspended" : w.publication_status}
                        label={
                          w.publication_status === "published"
                            ? "Diterbitkan"
                            : w.publication_status === "unpublished"
                              ? "Dibatalkan"
                              : "Draf"
                        }
                        category="publication"
                        size="sm"
                      />
                    </div>
                    {w.public_url ? (
                      <a
                        href={w.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 break-all text-xs text-emerald-300 hover:underline"
                      >
                        <span>{w.public_url}</span>
                        <ExternalLink size={11} aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>

                  <Link
                    to={`/projects/${w.project_id}`}
                    className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800/80"
                  >
                    Butiran Laman →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Card 4: Activity */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <div className="flex items-center gap-2">
            <History size={16} className="text-amber-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">Aktiviti Berkaitan</h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Aktiviti Direkodkan"
                description="Belum ada log audit bagi Akaun Perniagaan ini."
              />
            </div>
          ) : (
            <ol className="mt-4 space-y-3">
              {recentActivity.map((event) => (
                <li
                  key={event.id}
                  className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5 text-xs"
                >
                  <p className="font-semibold text-slate-200">{formatActivityLabel(event.action)}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Oleh: {event.actor_name || event.actor_email || "Sistem"}
                  </p>
                  {event.previous_status && event.new_status ? (
                    <p className="mt-0.5 text-[11px] text-cyan-300">
                      {formatAccountStatusLabel(event.previous_status)} → {formatAccountStatusLabel(event.new_status)}
                    </p>
                  ) : null}
                  {event.reason ? (
                    <p className="mt-1 text-[11px] text-slate-300">Sebab: {event.reason}</p>
                  ) : null}
                  <p className="vw-tabular-nums mt-1 text-[11px] text-slate-500">
                    {formatDateTime(event.created_at)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Card 5: Safe Delete Policy */}
        {canManage ? (
          <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-100">Polisi Pemadaman Selamat</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Akaun pelanggan tidak pernah dipadam apabila Akaun Perniagaan dipadam. Sebarang
                  projek, penerbitan, keluaran, langganan, bil, tiket atau penggunaan hosting akan
                  menyekat pemadaman kekal.
                </p>
              </div>
              {eligibility.can_delete ? (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Layak Dipadam Kekal
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  <ShieldAlert size={13} aria-hidden="true" />
                  Pemadaman Kekal Disekat
                </span>
              )}
            </div>

            {!eligibility.can_delete && eligibility.blocking_reasons.length > 0 ? (
              <ul className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-amber-100 md:grid-cols-2">
                {eligibility.blocking_reasons.map((reason) => (
                  <li key={reason} className="flex items-start gap-2">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}
      </div>

      <ConfirmDialog
        open={Boolean(nextStatus)}
        tone={nextStatus === "active" ? "primary" : nextStatus === "closed" ? "danger" : "warning"}
        title={
          nextStatus === "active"
            ? "Aktifkan Akaun Perniagaan"
            : nextStatus === "closed"
              ? "Tutup Akaun Perniagaan"
              : "Gantung Akaun Perniagaan"
        }
        description={`Tukar status "${data.name}" kepada ${formatAccountStatusLabel(nextStatus ?? "")}?`}
        consequences={[
          "Status akaun pelanggan dan penerbitan laman web kekal berasingan dan tidak berubah.",
          "Tindakan ini direkodkan dalam log audit.",
        ]}
        confirmLabel={`Sahkan: ${formatAccountStatusLabel(nextStatus ?? "")}`}
        loading={statusSubmitting}
        onConfirm={() => void handleStatusConfirm()}
        onCancel={() => {
          if (!statusSubmitting) setNextStatus(null);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        tone={eligibility.can_delete || eligibility.can_force_delete ? "danger" : "warning"}
        title={
          eligibility.can_delete
            ? "Padam Akaun Perniagaan Secara Kekal"
            : eligibility.can_force_delete
              ? "Padam Paksa Akaun Perniagaan (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          eligibility.can_delete
            ? `Akaun Perniagaan "${data.name}" akan dipadam secara kekal. Akaun pelanggan kekal utuh.`
            : eligibility.can_force_delete
              ? `Akaun Perniagaan "${data.name}" mempunyai projek/langganan berkaitan. Sebagai Super Admin, semua data perniagaan ini akan dipadam kekal sementara akaun log masuk pelanggan dikekalkan.`
              : `Akaun Perniagaan "${data.name}" tidak boleh dipadam kerana kebergantungan berikut masih wujud.`
        }
        consequences={
          eligibility.can_delete
            ? [
                "Tiada projek, penerbitan, keluaran, langganan, bil, tiket atau penggunaan hosting.",
                "Akaun pelanggan tidak akan terjejas. Tindakan ini tidak boleh dibatalkan.",
              ]
            : eligibility.can_force_delete
              ? [
                  ...eligibility.blocking_reasons,
                  "Semua projek, penerbitan, keluaran, langganan dan tiket di bawah Akaun Perniagaan ini akan dipadam kekal.",
                  "Akaun log masuk pelanggan dikekalkan.",
                ]
              : [
                  ...(eligibility.force_blocking_reasons ?? eligibility.blocking_reasons),
                  "Sila gantung akaun sebagai tindakan alternatif yang selamat.",
                ]
        }
        requireConfirmText={
          eligibility.can_delete || eligibility.can_force_delete ? data.name : undefined
        }
        requireReason={!eligibility.can_delete && Boolean(eligibility.can_force_delete)}
        confirmLabel={
          eligibility.can_delete
            ? "Padam Kekal"
            : eligibility.can_force_delete
              ? "Padam Paksa Kekal"
              : data.status === "active"
                ? "Gantung Sebaliknya"
                : "Faham"
        }
        cancelLabel={eligibility.can_delete || eligibility.can_force_delete ? "Batal" : "Tutup"}
        loading={deleteSubmitting}
        onConfirm={(reason) => {
          if (eligibility.can_delete || eligibility.can_force_delete) {
            void handleSafeDeleteConfirm(reason);
          } else if (data.status === "active") {
            setDeleteOpen(false);
            setNextStatus("suspended");
          } else {
            setDeleteOpen(false);
          }
        }}
        onCancel={() => {
          if (!deleteSubmitting) setDeleteOpen(false);
        }}
      />
      <ChangePlanDialog
        open={changePlanOpen}
        tenantId={data.id}
        businessName={data.name}
        businessSlug={data.slug}
        customerEmail={data.owner?.email}
        currentPlanCode={data.active_plan_code}
        currentProvider={data.active_subscription?.payment_provider}
        onClose={() => setChangePlanOpen(false)}
        onSuccess={() => {
          setChangePlanOpen(false);
          void loadDetail();
        }}
      />
    </div>
  );
}
