// pragma: allowlist secret
import {
  ArrowLeft,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  History,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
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
import { CreateCustomerDialog, type CreatedCustomerRecord } from "./CreateCustomerDialog";
import { ChangePlanDialog, formatPlanBadgeLabel, planBadgeClassName } from "./ChangePlanDialog";

type DeletionEligibility = {
  can_delete: boolean;
  can_force_delete?: boolean;
  is_protected_super_admin: boolean;
  blocking_reasons: string[];
  force_blocking_reasons?: string[];
  counts: {
    business_accounts: number;
    websites: number;
    published_websites: number;
    site_releases: number;
    subscriptions: number;
    payment_records: number;
    support_tickets: number;
    platform_staff: number;
    audit_actor_events: number;
  };
};

type UserRow = {
  id: string;
  email: string;
  name?: string;
  account_status: string;
  email_verified?: boolean;
  email_verified_at?: string | null;
  created_at?: string | null;
  tenant_count: number;
  business_accounts_count?: number;
  primary_tenant_id?: string | null;
  active_plan_code?: string | null;
  websites_count?: number | null;
  published_websites_count?: number | null;
  draft_websites_count?: number | null;
  last_activity_at?: string | null;
  is_protected_super_admin?: boolean;
};

type ActiveSubscriptionSummary = {
  id: string;
  plan_code: string;
  status: string;
  payment_provider: string | null;
  starts_at: string | null;
  ends_at: string | null;
};

type MembershipRow = {
  membership_id: string;
  tenant_id: string;
  tenant_name: string | null;
  tenant_status: string | null;
  role: string;
  joined_at: string | null;
  websites_count?: number | null;
  active_plan_code?: string | null;
  active_subscription?: ActiveSubscriptionSummary | null;
};

type WebsiteRow = {
  project_id: string;
  public_id: string | null;
  display_name: string;
  tenant_id: string;
  tenant_name: string | null;
  publication_status: "published" | "draft";
  public_url: string | null;
  latest_generation_status: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type CustomerActivityRow = {
  id: string;
  action: string;
  actor_name: string | null;
  actor_email: string | null;
  reason: string | null;
  created_at: string | null;
};

type UserDetail = {
  id: string;
  email: string;
  name?: string;
  account_status: string;
  email_verified?: boolean;
  email_verified_at?: string | null;
  created_at?: string | null;
  tenant_count?: number;
  business_accounts_count?: number;
  tenant_memberships?: MembershipRow[];
  websites?: WebsiteRow[] | null;
  recent_activity?: CustomerActivityRow[];
  is_protected_super_admin?: boolean;
  can_edit_profile?: boolean;
  deletion_eligibility?: DeletionEligibility;
  permissions?: {
    can_manage: boolean;
    can_manage_subscriptions?: boolean;
    can_view_tenants: boolean;
    can_view_projects: boolean;
  };
};

type SortOption = "created_at:desc" | "created_at:asc" | "name:asc" | "name:desc" | "account_status:asc";

const ACTIVITY_LABELS: Record<string, string> = {
  "customer.user.created": "Akaun pelanggan dicipta",
  "customer.user.updated": "Profil pelanggan dikemas kini",
  "customer.user.suspended": "Akaun pelanggan dinyahaktifkan",
  "customer.user.unsuspended": "Akaun pelanggan diaktifkan semula",
  "customer.user.deleted": "Akaun pelanggan dipadam kekal",
  "billing.subscription_adjusted": "Pelan langganan dilaraskan secara manual",
  "support.customer.viewed": "Butiran dilihat oleh Sokongan",
  "platform_staff.protected_super_admin_blocked": "Percubaan tindakan terlindung disekat",
};

const ROLE_LABELS: Record<string, string> = {
  owner: "Pemilik",
  admin: "Pentadbir",
  member: "Ahli",
  editor: "Penyunting",
};

function getInitials(name: string | undefined | null, email: string): string {
  const source = (name ?? "").trim() || email.split("@")[0] || "PL";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatActivityLabel(action: string): string {
  return ACTIVITY_LABELS[action] ?? action.replaceAll(".", " ");
}

function formatRoleLabel(role: string): string {
  return ROLE_LABELS[role.toLowerCase()] ?? role;
}

export function UsersPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canView = hasPermission(me, "users.view");
  const canManage = hasPermission(me, "users.manage");
  const canDelete = isSuperAdmin(me);
  const currentUserId = me?.user.id ?? "";
  const staffId = me?.staff.id ?? "";

  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "");
  const [verifiedFilter, setVerifiedFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("created_at:desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<UserRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<{ user: UserRow; action: "suspend" | "unsuspend" } | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const [deleteCheckLoadingId, setDeleteCheckLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ user: UserRow; eligibility: DeletionEligibility } | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  useEffect(() => {
    if (searchParams.get("create") === "1" && canManage) {
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("create");
      setSearchParams(next, { replace: true });
    }
  }, [canManage, searchParams, setSearchParams]);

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

  const loadUsers = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.paginated<UserRow>("/users", {
        per_page: 20,
        page,
        q: debouncedQuery || undefined,
        account_status: statusFilter || undefined,
        email_verified: verifiedFilter || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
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
  }, [canView, debouncedQuery, fromDate, page, sortDir, sortField, statusFilter, toDate, verifiedFilter]);

  useEffect(() => {
    if (!staffId && !canView) return;
    void loadUsers();
  }, [loadUsers, staffId, canView]);

  const hasActiveFilters = Boolean(
    searchInput.trim() || statusFilter || verifiedFilter || fromDate || toDate || sortOption !== "created_at:desc",
  );

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setStatusFilter("");
    setVerifiedFilter("");
    setFromDate("");
    setToDate("");
    setSortOption("created_at:desc");
    setPage(1);
  };

  const handleCreated = (customer: CreatedCustomerRecord) => {
    setCreateOpen(false);
    pushToast({
      tone: "success",
      title: "Pelanggan berjaya ditambah",
      description: `Akaun ${customer.email} telah diwujudkan.`,
    });
    setPage(1);
    void loadUsers();
  };

  const confirmStatusChange = async () => {
    if (!statusTarget) return;
    setStatusSubmitting(true);
    try {
      if (statusTarget.action === "suspend") {
        await platformStaffApi.post(`/users/${statusTarget.user.id}/suspend`, {
          reason: "Dinyahaktifkan melalui konsol admin GOSME",
        });
        pushToast({
          tone: "warning",
          title: "Akaun pelanggan dinyahaktifkan",
          description: `Akses log masuk bagi ${statusTarget.user.email} telah digantung.`,
        });
      } else {
        await platformStaffApi.post(`/users/${statusTarget.user.id}/unsuspend`, {
          reason: "Diaktifkan semula melalui konsol admin GOSME",
        });
        pushToast({
          tone: "success",
          title: "Akaun pelanggan diaktifkan",
          description: `Akaun ${statusTarget.user.email} kini aktif semula.`,
        });
      }
      setStatusTarget(null);
      await loadUsers();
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
    async (user: UserRow) => {
      setDeleteCheckLoadingId(user.id);
      try {
        const res = await platformStaffApi.get<{ data: UserDetail }>(`/users/${user.id}`);
        const eligibility: DeletionEligibility = res.data.deletion_eligibility ?? {
          can_delete: false,
          is_protected_super_admin: Boolean(res.data.is_protected_super_admin),
          blocking_reasons: ["Status kebergantungan akaun tidak dapat disahkan."],
          counts: {
            business_accounts: res.data.business_accounts_count ?? res.data.tenant_count ?? 0,
            websites: 0,
            published_websites: 0,
            site_releases: 0,
            subscriptions: 0,
            payment_records: 0,
            support_tickets: 0,
            platform_staff: 0,
            audit_actor_events: 0,
          },
        };
        setDeleteTarget({ user, eligibility });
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
      await platformStaffApi.delete(`/users/${deleteTarget.user.id}`, {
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
        title: isForce ? "Pelanggan dipadam paksa" : "Pelanggan dipadam kekal",
        description: `Akaun ${deleteTarget.user.email} telah dipadam daripada sistem.`,
      });
      setDeleteTarget(null);
      await loadUsers();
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

  const columns = useMemo<DataTableColumn<UserRow>[]>(
    () => [
      {
        key: "customer",
        header: "Pelanggan",
        render: (row) => (
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-xs font-bold text-emerald-300"
            >
              {getInitials(row.name, row.email)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  to={`/users/${row.id}`}
                  className="truncate font-semibold text-slate-100 transition-colors hover:text-emerald-300"
                >
                  {row.name?.trim() || row.email}
                </Link>
                {row.is_protected_super_admin ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    <ShieldCheck size={10} aria-hidden="true" />
                    Super Admin
                  </span>
                ) : null}
              </div>
              <p className="truncate text-xs text-slate-400">{row.email}</p>
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status Akaun",
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={row.account_status} category="account" size="sm" />
            {row.email_verified ? (
              <StatusBadge status="verified" size="sm" label="E-mel Disahkan" />
            ) : (
              <StatusBadge status="pending" size="sm" label="Belum Disahkan" />
            )}
          </div>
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
        key: "business_accounts",
        header: "Akaun Perniagaan",
        align: "center",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (row) => {
          const count = row.business_accounts_count ?? row.tenant_count ?? 0;
          return (
            <span className="vw-tabular-nums inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#0B1324] px-2.5 py-1 text-xs font-medium text-slate-200">
              <Building2 size={13} className="text-cyan-400" aria-hidden="true" />
              {count}
            </span>
          );
        },
      },
      {
        key: "websites",
        header: "Laman Web",
        render: (row) => {
          if (row.websites_count === null || row.websites_count === undefined) {
            return <span className="text-xs text-slate-500">—</span>;
          }
          const total = row.websites_count;
          const pub = row.published_websites_count ?? 0;
          const draft = row.draft_websites_count ?? Math.max(0, total - pub);
          if (total === 0) {
            return <span className="text-xs text-slate-500">0 laman</span>;
          }
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="vw-tabular-nums text-xs font-semibold text-slate-200">
                {total} laman
              </span>
              {pub > 0 ? (
                <StatusBadge status="published" category="publication" size="sm" label={`${pub} Diterbitkan`} />
              ) : null}
              {draft > 0 ? (
                <StatusBadge status="draft" category="publication" size="sm" label={`${draft} Draf`} />
              ) : null}
            </div>
          );
        },
      },
      {
        key: "created_at",
        header: "Tarikh Daftar",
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
        render: (row) => {
          const isSelf = row.id === currentUserId;
          const isProtected = Boolean(row.is_protected_super_admin);
          const canMutateRow = canManage && !isProtected && !isSelf;
          const canDeleteRow = canDelete && !isProtected && !isSelf;

          return (
            <ActionMenu
              triggerLabel={`Tindakan untuk ${row.name || row.email}`}
              items={[
                {
                  id: "view",
                  label: "Lihat Butiran",
                  icon: <Eye size={14} />,
                  to: `/users/${row.id}`,
                },
                {
                  id: "suspend",
                  label: "Nyahaktifkan Akaun",
                  icon: <PauseCircle size={14} />,
                  hidden: !canMutateRow || row.account_status !== "active",
                  onSelect: () => setStatusTarget({ user: row, action: "suspend" }),
                },
                {
                  id: "unsuspend",
                  label: "Aktifkan Akaun",
                  icon: <PlayCircle size={14} />,
                  hidden: !canMutateRow || row.account_status === "active",
                  onSelect: () => setStatusTarget({ user: row, action: "unsuspend" }),
                },
                {
                  id: "delete",
                  label: deleteCheckLoadingId === row.id ? "Menyemak syarat…" : "Padam Pelanggan",
                  icon: <Trash2 size={14} />,
                  tone: "danger",
                  separatorBefore: true,
                  disabled: deleteCheckLoadingId === row.id,
                  hidden: !canDeleteRow,
                  onSelect: () => void openDeleteFlow(row),
                },
              ]}
            />
          );
        },
      },
    ],
    [canDelete, canManage, currentUserId, deleteCheckLoadingId, openDeleteFlow],
  );

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Pengurusan Pelanggan"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat senarai pelanggan GOSME."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.1em] text-emerald-300/90 uppercase">
            Pengurusan Pelanggan
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Pelanggan</h1>
          <p className="mt-1 text-sm text-slate-400">
            Urus akaun pelanggan, status pengesahan, Akaun Perniagaan dan laman web berkaitan.
          </p>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadUsers()}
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
              <UserPlus size={15} aria-hidden="true" />
              <span>Tambah Pelanggan</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <label className="relative block min-w-0 md:col-span-2">
            <span className="sr-only">Cari nama atau e-mel pelanggan</span>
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
              placeholder="Cari nama atau e-mel pelanggan…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Akaun</span>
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
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Pengesahan E-mel</span>
            <select
              value={verifiedFilter}
              onChange={(e) => {
                setVerifiedFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Pengesahan</option>
              <option value="verified">E-mel Disahkan</option>
              <option value="unverified">Belum Disahkan</option>
            </select>
          </label>

          <label className="block min-w-0 lg:col-span-2">
            <span className="sr-only">Susun Senarai</span>
            <select
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value as SortOption);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="created_at:desc">Susun: Tarikh Daftar (Terbaharu)</option>
              <option value="created_at:asc">Susun: Tarikh Daftar (Terlama)</option>
              <option value="name:asc">Susun: Nama (A–Z)</option>
              <option value="name:desc">Susun: Nama (Z–A)</option>
              <option value="account_status:asc">Susun: Status Akaun</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-slate-400/10 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <span className="shrink-0">Dari:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs text-slate-100 [color-scheme:dark] focus:border-emerald-400/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <span className="shrink-0">Hingga:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-slate-400/20 bg-[#0B1324] px-2.5 text-xs text-slate-100 [color-scheme:dark] focus:border-emerald-400/60 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            {meta ? (
              <span className="vw-tabular-nums text-xs text-slate-400">
                {meta.total} pelanggan ditemui
              </span>
            ) : null}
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
      </div>

      {/* Table / Mobile Cards */}
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        loading={loading}
        error={error}
        onRetry={() => void loadUsers()}
        pagination={meta}
        onPageChange={setPage}
        caption="Senarai pelanggan berdaftar GOSME"
        emptyTitle="Tiada pelanggan ditemui"
        emptyDescription="Tiada rekod pelanggan sepadan dengan carian atau penapis semasa."
        renderMobileCard={(row) => {
          const isSelf = row.id === currentUserId;
          const isProtected = Boolean(row.is_protected_super_admin);
          const canMutateRow = canManage && !isProtected && !isSelf;
          const canDeleteRow = canDelete && !isProtected && !isSelf;
          const businessCount = row.business_accounts_count ?? row.tenant_count ?? 0;

          return (
            <div className="min-w-0 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-xs font-bold text-emerald-300"
                  >
                    {getInitials(row.name, row.email)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/users/${row.id}`}
                      className="block truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                    >
                      {row.name?.trim() || row.email}
                    </Link>
                    <p className="break-all text-xs text-slate-400">{row.email}</p>
                  </div>
                </div>
                <ActionMenu
                  triggerLabel={`Tindakan untuk ${row.name || row.email}`}
                  items={[
                    { id: "view", label: "Lihat Butiran", icon: <Eye size={14} />, to: `/users/${row.id}` },
                    {
                      id: "suspend",
                      label: "Nyahaktifkan Akaun",
                      icon: <PauseCircle size={14} />,
                      hidden: !canMutateRow || row.account_status !== "active",
                      onSelect: () => setStatusTarget({ user: row, action: "suspend" }),
                    },
                    {
                      id: "unsuspend",
                      label: "Aktifkan Akaun",
                      icon: <PlayCircle size={14} />,
                      hidden: !canMutateRow || row.account_status === "active",
                      onSelect: () => setStatusTarget({ user: row, action: "unsuspend" }),
                    },
                    {
                      id: "delete",
                      label: "Padam Pelanggan",
                      icon: <Trash2 size={14} />,
                      tone: "danger",
                      separatorBefore: true,
                      hidden: !canDeleteRow,
                      onSelect: () => void openDeleteFlow(row),
                    },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge status={row.account_status} category="account" size="sm" />
                {row.email_verified ? (
                  <StatusBadge status="verified" size="sm" label="E-mel Disahkan" />
                ) : (
                  <StatusBadge status="pending" size="sm" label="Belum Disahkan" />
                )}
                {isProtected ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    <ShieldCheck size={10} aria-hidden="true" />
                    Super Admin
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-slate-400/10 pt-2.5 text-xs">
                <div>
                  <span className="block text-[11px] text-slate-500">Akaun Perniagaan</span>
                  <span className="vw-tabular-nums font-semibold text-slate-200">{businessCount}</span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Laman Web</span>
                  <span className="vw-tabular-nums font-semibold text-slate-200">
                    {row.websites_count !== null && row.websites_count !== undefined
                      ? `${row.websites_count} (${row.published_websites_count ?? 0} diterbitkan)`
                      : "—"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-400/10 pt-2 text-[11px] text-slate-500">
                <span>Daftar: {formatDateTime(row.created_at ?? null)}</span>
                <Link to={`/users/${row.id}`} className="font-semibold text-emerald-300 hover:text-emerald-200">
                  Butiran →
                </Link>
              </div>
            </div>
          );
        }}
      />

      {/* Create Customer Modal */}
      <CreateCustomerDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      {/* Suspend / Activate Confirmation */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        tone={statusTarget?.action === "suspend" ? "warning" : "primary"}
        title={
          statusTarget?.action === "suspend"
            ? "Nyahaktifkan Akaun Pelanggan"
            : "Aktifkan Semula Akaun Pelanggan"
        }
        description={
          statusTarget?.action === "suspend"
            ? `Adakah anda pasti mahu menyahaktifkan akaun ${statusTarget.user.email}?`
            : `Adakah anda pasti mahu mengaktifkan semula akaun ${statusTarget?.user.email ?? ""}?`
        }
        consequences={
          statusTarget?.action === "suspend"
            ? [
                "Semua sesi log masuk aktif pelanggan akan dibatalkan serta-merta.",
                "Akaun Perniagaan, laman web dan rekod sedia ada akan dikekalkan.",
                "Akaun boleh diaktifkan semula pada bila-bila masa.",
              ]
            : ["Pelanggan akan dibenarkan log masuk semula menggunakan kelayakan sedia ada."]
        }
        confirmLabel={statusTarget?.action === "suspend" ? "Nyahaktifkan Akaun" : "Aktifkan Akaun"}
        loading={statusSubmitting}
        onConfirm={() => void confirmStatusChange()}
        onCancel={() => {
          if (!statusSubmitting) setStatusTarget(null);
        }}
      />

      {/* Safe / Force Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        tone={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? "danger"
            : "warning"
        }
        title={
          deleteTarget?.eligibility.can_delete
            ? "Padam Akaun Pelanggan Secara Kekal"
            : deleteTarget?.eligibility.can_force_delete
              ? "Padam Paksa Akaun Pelanggan (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          deleteTarget?.eligibility.can_delete
            ? `Tindakan ini akan memadam akaun ${deleteTarget.user.name || deleteTarget.user.email} (${deleteTarget.user.email}) secara kekal.`
            : deleteTarget?.eligibility.can_force_delete
              ? `Akaun ${deleteTarget.user.email} mempunyai Akaun Perniagaan/laman web berkaitan. Sebagai Super Admin, akaun ini dan aset miliknya sendiri akan dipadam kekal (akaun berkongsi & pelanggan lain dipelihara).`
              : `Akaun ${deleteTarget?.user.email ?? ""} tidak boleh dipadam secara kekal kerana masih mempunyai kebergantungan yang perlu dipelihara.`
        }
        consequences={
          deleteTarget?.eligibility.can_delete
            ? [
                "Tiada Akaun Perniagaan, laman web, langganan atau rekod pembayaran dikaitkan.",
                "Tindakan ini tidak boleh dibatalkan dan akan direkodkan dalam log audit.",
              ]
            : deleteTarget?.eligibility.can_force_delete
              ? [
                  ...deleteTarget.eligibility.blocking_reasons,
                  "Akaun Perniagaan milik tunggal pelanggan ini beserta laman webnya akan dipadam kekal.",
                  "Pelanggan lain dan akaun Super Admin tidak akan terjejas.",
                ]
              : [
                  ...(deleteTarget?.eligibility.force_blocking_reasons ??
                    deleteTarget?.eligibility.blocking_reasons ??
                    []),
                  "Sila gunakan tindakan Nyahaktifkan Akaun sebagai pilihan lalai yang selamat.",
                ]
        }
        requireConfirmText={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? deleteTarget.user.email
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
              : deleteTarget?.user.account_status === "active"
                ? "Nyahaktifkan Sebaliknya"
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
          } else if (deleteTarget.user.account_status === "active") {
            const target = deleteTarget.user;
            setDeleteTarget(null);
            setStatusTarget({ user: target, action: "suspend" });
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

export function UserDetailPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();

  const canView = hasPermission(me, "users.view");
  const canManage = hasPermission(me, "users.manage");
  const canManageSubscriptions = hasPermission(me, "subscriptions.manage");
  const canDelete = isSuperAdmin(me);
  const currentUserId = me?.user.id ?? "";

  const [data, setData] = useState<UserDetail | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [statusDialog, setStatusDialog] = useState<"suspend" | "unsuspend" | null>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [planTarget, setPlanTarget] = useState<MembershipRow | null>(null);

  const loadDetail = useCallback(async () => {
    if (!userId || !canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{ data: UserDetail }>(`/users/${userId}`);
      setData(res.data);
      setName(String(res.data.name ?? ""));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [canView, userId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Butiran Pelanggan"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat butiran pelanggan ini."
      />
    );
  }

  if (loading && !data) {
    return <LoadingSkeleton variant="page" label="Memuatkan butiran pelanggan…" />;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link
          to="/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Pelanggan</span>
        </Link>
        <ErrorState message={error} onRetry={() => void loadDetail()} />
      </div>
    );
  }

  if (!data) return null;

  const memberships = data.tenant_memberships ?? [];
  const primaryMembership = memberships.find((m) => m.role.toLowerCase() === "owner") ?? memberships[0] ?? null;
  const websites = data.websites;
  const recentActivity = data.recent_activity ?? [];
  const eligibility = data.deletion_eligibility;
  const isProtected = Boolean(data.is_protected_super_admin);
  const isSelf = data.id === currentUserId;
  const canMutateAccount = canManage && !isProtected && !isSelf;
  const canDeleteAccount = canDelete && !isProtected && !isSelf;
  const canEditProfile = Boolean(data.can_edit_profile ?? (canManage && !isProtected));

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !name.trim()) return;
    setSavingName(true);
    try {
      await platformStaffApi.patch(`/users/${userId}`, { name: name.trim() });
      pushToast({
        tone: "success",
        title: "Profil dikemas kini",
        description: "Nama pelanggan berjaya disimpan.",
      });
      await loadDetail();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal mengemas kini profil",
        description: (err as ApiError).message,
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleStatusConfirm = async () => {
    if (!userId || !statusDialog) return;
    setStatusSubmitting(true);
    try {
      if (statusDialog === "suspend") {
        await platformStaffApi.post(`/users/${userId}/suspend`, {
          reason: "Dinyahaktifkan melalui halaman butiran pelanggan",
        });
        pushToast({
          tone: "warning",
          title: "Akaun dinyahaktifkan",
          description: `Akses log masuk bagi ${data.email} telah digantung.`,
        });
      } else {
        await platformStaffApi.post(`/users/${userId}/unsuspend`, {
          reason: "Diaktifkan semula melalui halaman butiran pelanggan",
        });
        pushToast({
          tone: "success",
          title: "Akaun diaktifkan semula",
          description: `Akaun ${data.email} kini aktif.`,
        });
      }
      setStatusDialog(null);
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
    if (!userId || !eligibility) return;
    const isForce = !eligibility.can_delete && Boolean(eligibility.can_force_delete);
    if (!eligibility.can_delete && !isForce) return;
    setDeleteSubmitting(true);
    try {
      await platformStaffApi.delete(`/users/${userId}`, {
        ...(isForce ? { force: true } : {}),
        reason:
          reason && reason.trim().length > 0
            ? reason.trim()
            : isForce
              ? "Pemadaman paksa Super Admin melalui halaman butiran pelanggan"
              : "Pemadaman kekal selamat melalui halaman butiran pelanggan",
      });
      pushToast({
        tone: "success",
        title: isForce ? "Akaun pelanggan dipadam paksa" : "Akaun pelanggan dipadam kekal",
        description: `Akaun ${data.email} telah dipadam daripada sistem.`,
      });
      navigate("/users");
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Pemadaman disekat",
        description: (err as ApiError).message,
      });
      setDeleteDialogOpen(false);
      await loadDetail();
    } finally {
      setDeleteSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Pelanggan</span>
        </Link>
        <button
          type="button"
          onClick={() => void loadDetail()}
          disabled={loading}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800/80 disabled:opacity-50"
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
              className="grid size-14 shrink-0 place-items-center rounded-2xl border border-emerald-500/30 bg-emerald-500/15 text-lg font-bold text-emerald-300"
            >
              {getInitials(data.name, data.email)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-bold text-slate-50 sm:text-2xl">
                  {data.name?.trim() || data.email}
                </h1>
                {isProtected ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                    <ShieldCheck size={12} aria-hidden="true" />
                    Super Admin Terlindung
                  </span>
                ) : null}
              </div>
              <p className="mt-1 break-all text-sm text-slate-400">{data.email}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={data.account_status} category="account" />
                {data.email_verified ? (
                  <StatusBadge status="verified" label="E-mel Disahkan" />
                ) : (
                  <StatusBadge status="pending" label="E-mel Belum Disahkan" />
                )}
                {primaryMembership ? (
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${planBadgeClassName(primaryMembership.active_plan_code)}`}
                  >
                    Pelan {formatPlanBadgeLabel(primaryMembership.active_plan_code)}
                  </span>
                ) : null}
                <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
                  {memberships.length} Akaun Perniagaan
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
            {canManageSubscriptions && primaryMembership ? (
              <button
                type="button"
                onClick={() => setPlanTarget(primaryMembership)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <ArrowUpDown size={15} aria-hidden="true" />
                <span>Naik / Turun Taraf Pelan</span>
              </button>
            ) : null}

            {canMutateAccount ? (
              <>
                {data.account_status === "active" ? (
                  <button
                    type="button"
                    onClick={() => setStatusDialog("suspend")}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
                  >
                    <PauseCircle size={15} aria-hidden="true" />
                    <span>Nyahaktifkan Akaun</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStatusDialog("unsuspend")}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25"
                  >
                    <PlayCircle size={15} aria-hidden="true" />
                    <span>Aktifkan Akaun</span>
                  </button>
                )}

                {canDeleteAccount ? (
                  <button
                    type="button"
                    onClick={() => setDeleteDialogOpen(true)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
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

      {/* Detail Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Card 1: Profile & Account Info */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <h2 className="text-sm font-semibold text-slate-100">Maklumat Akaun Pelanggan</h2>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">ID Pelanggan</dt>
              <dd className="mt-1 break-all font-mono text-slate-200">{data.id}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Tarikh Pendaftaran</dt>
              <dd className="vw-tabular-nums mt-1 text-slate-200">{formatDateTime(data.created_at ?? null)}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Pengesahan E-mel</dt>
              <dd className="mt-1 text-slate-200">
                {data.email_verified_at
                  ? formatDateTime(data.email_verified_at)
                  : data.email_verified
                    ? "Disahkan"
                    : "Belum disahkan"}
              </dd>
            </div>
          </dl>

          {canEditProfile ? (
            <form onSubmit={(e) => void handleSaveName(e)} className="mt-5 space-y-3 border-t border-slate-400/15 pt-4">
              <label className="block text-xs font-medium text-slate-300">
                Kemas Kini Nama Pelanggan
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={savingName || !name.trim()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
              >
                <Save size={14} aria-hidden="true" />
                <span>{savingName ? "Menyimpan…" : "Simpan Nama"}</span>
              </button>
            </form>
          ) : isProtected && canManage ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-200">
              <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>Akaun Super Admin ini dilindungi daripada perubahan oleh admin biasa.</span>
            </div>
          ) : null}
        </section>

        {/* Card 2: Associated Business Accounts */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 size={16} className="text-cyan-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">Akaun Perniagaan Berkaitan</h2>
            </div>
            <span className="vw-tabular-nums rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
              {memberships.length} rekod
            </span>
          </div>

          {memberships.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Akaun Perniagaan"
                description="Pelanggan ini belum dikaitkan dengan mana-mana Akaun Perniagaan."
              />
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {memberships.map((m) => (
                <div
                  key={m.membership_id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/tenants/${m.tenant_id}`}
                        className="truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                      >
                        {m.tenant_name ?? m.tenant_id}
                      </Link>
                      {m.tenant_status ? (
                        <StatusBadge status={m.tenant_status} category="account" size="sm" />
                      ) : null}
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${planBadgeClassName(m.active_plan_code)}`}
                      >
                        {formatPlanBadgeLabel(m.active_plan_code)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Peranan: <span className="text-slate-200">{formatRoleLabel(m.role)}</span>
                      {typeof m.websites_count === "number" ? (
                        <>
                          {" · "}
                          <span className="vw-tabular-nums text-slate-200">{m.websites_count} Laman Web</span>
                        </>
                      ) : null}
                      {m.joined_at ? (
                        <>
                          {" · "}Sertai: {formatDateTime(m.joined_at)}
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canManageSubscriptions ? (
                      <button
                        type="button"
                        onClick={() => setPlanTarget(m)}
                        className="inline-flex min-h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/20"
                      >
                        <ArrowUpDown size={13} aria-hidden="true" />
                        <span>Tukar Pelan</span>
                      </button>
                    ) : null}
                    <Link
                      to={`/tenants/${m.tenant_id}`}
                      className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400/40 hover:bg-emerald-500/10"
                    >
                      Lihat Akaun Perniagaan →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Card 3: Associated Websites */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe size={16} className="text-emerald-400" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">Laman Web Berkaitan</h2>
            </div>
            {Array.isArray(websites) ? (
              <span className="vw-tabular-nums rounded-full border border-slate-400/20 bg-[#0B1324] px-2.5 py-0.5 text-xs text-slate-300">
                {websites.length} laman
              </span>
            ) : null}
          </div>

          {websites === null || websites === undefined ? (
            <p className="mt-4 rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs text-slate-400">
              Peranan anda tidak mempunyai kebenaran untuk melihat senarai Laman Web pelanggan ini.
            </p>
          ) : websites.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Laman Web"
                description="Belum ada laman web dibina di bawah Akaun Perniagaan pelanggan ini."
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
                      <span className="truncate text-sm font-semibold text-slate-100">
                        {w.display_name || w.project_id}
                      </span>
                      <StatusBadge
                        status={w.publication_status}
                        category="publication"
                        size="sm"
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Akaun Perniagaan:{" "}
                      <Link to={`/tenants/${w.tenant_id}`} className="text-cyan-300 hover:underline">
                        {w.tenant_name ?? w.tenant_id}
                      </Link>
                      {w.created_at ? ` · Dicipta: ${formatDateTime(w.created_at)}` : ""}
                    </p>
                    {w.public_url ? (
                      <a
                        href={w.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex max-w-full items-center gap-1 break-all text-xs text-emerald-300 hover:underline"
                      >
                        <span>{w.public_url}</span>
                        <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>

                  <Link
                    to={`/projects?tenantId=${w.tenant_id}`}
                    className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-xl border border-slate-400/20 bg-[#101B2E] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-400/40 hover:bg-slate-800/80"
                  >
                    Urus Laman Web →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Card 4: Related Activity */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <div className="flex items-center gap-2">
            <History size={16} className="text-amber-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">Aktiviti Berkaitan</h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Aktiviti Direkodkan"
                description="Belum ada log audit yang direkodkan terhadap akaun pelanggan ini."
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

        {/* Card 5: Safe Delete Policy Status */}
        {canManage && eligibility ? (
          <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-100">Polisi Pemadaman Selamat</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Tindakan lalai GOSME ialah <strong className="text-slate-200">Nyahaktifkan Akaun</strong>.
                  Pemadaman kekal hanya dibenarkan apabila tiada Akaun Perniagaan, laman web, langganan
                  atau rekod kewangan yang perlu dipelihara.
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

      {/* Suspend / Activate Confirmation */}
      <ConfirmDialog
        open={Boolean(statusDialog)}
        tone={statusDialog === "suspend" ? "warning" : "primary"}
        title={
          statusDialog === "suspend"
            ? "Nyahaktifkan Akaun Pelanggan"
            : "Aktifkan Semula Akaun Pelanggan"
        }
        description={
          statusDialog === "suspend"
            ? `Adakah anda pasti mahu menyahaktifkan akaun ${data.email}?`
            : `Adakah anda pasti mahu mengaktifkan semula akaun ${data.email}?`
        }
        consequences={
          statusDialog === "suspend"
            ? [
                "Semua sesi log masuk aktif pelanggan akan dibatalkan serta-merta.",
                "Status Akaun Perniagaan dan laman web sedia ada tidak berubah.",
              ]
            : ["Pelanggan akan dapat log masuk semula menggunakan kelayakan sedia ada."]
        }
        confirmLabel={statusDialog === "suspend" ? "Nyahaktifkan Akaun" : "Aktifkan Akaun"}
        loading={statusSubmitting}
        onConfirm={() => void handleStatusConfirm()}
        onCancel={() => {
          if (!statusSubmitting) setStatusDialog(null);
        }}
      />

      {/* Safe / Force Delete Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen && Boolean(eligibility)}
        tone={eligibility?.can_delete || eligibility?.can_force_delete ? "danger" : "warning"}
        title={
          eligibility?.can_delete
            ? "Padam Akaun Pelanggan Secara Kekal"
            : eligibility?.can_force_delete
              ? "Padam Paksa Akaun Pelanggan (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          eligibility?.can_delete
            ? `Akaun ${data.name || data.email} (${data.email}) akan dipadam secara kekal.`
            : eligibility?.can_force_delete
              ? `Akaun ${data.email} mempunyai Akaun Perniagaan/laman web berkaitan. Sebagai Super Admin, akaun ini dan aset miliknya sendiri akan dipadam kekal (akaun berkongsi & pelanggan lain dipelihara).`
              : `Akaun ${data.email} tidak boleh dipadam secara kekal kerana kebergantungan berikut masih wujud.`
        }
        consequences={
          eligibility?.can_delete
            ? [
                "Tiada Akaun Perniagaan, laman web, langganan atau rekod pembayaran berkaitan.",
                "Tindakan ini tidak boleh dibatalkan dan direkodkan dalam log audit.",
              ]
            : eligibility?.can_force_delete
              ? [
                  ...eligibility.blocking_reasons,
                  "Akaun Perniagaan milik tunggal pelanggan ini beserta laman webnya akan dipadam kekal.",
                  "Pelanggan lain dan akaun Super Admin tidak akan terjejas.",
                ]
              : [
                  ...(eligibility?.force_blocking_reasons ?? eligibility?.blocking_reasons ?? []),
                  "Sila gunakan Nyahaktifkan Akaun sebagai tindakan lalai yang selamat.",
                ]
        }
        requireConfirmText={
          eligibility?.can_delete || eligibility?.can_force_delete ? data.email : undefined
        }
        requireReason={!eligibility?.can_delete && Boolean(eligibility?.can_force_delete)}
        confirmLabel={
          eligibility?.can_delete
            ? "Padam Kekal"
            : eligibility?.can_force_delete
              ? "Padam Paksa Kekal"
              : data.account_status === "active"
                ? "Nyahaktifkan Sebaliknya"
                : "Faham"
        }
        cancelLabel={eligibility?.can_delete || eligibility?.can_force_delete ? "Batal" : "Tutup"}
        loading={deleteSubmitting}
        onConfirm={(reason) => {
          if (eligibility?.can_delete || eligibility?.can_force_delete) {
            void handleSafeDeleteConfirm(reason);
          } else if (data.account_status === "active") {
            setDeleteDialogOpen(false);
            setStatusDialog("suspend");
          } else {
            setDeleteDialogOpen(false);
          }
        }}
        onCancel={() => {
          if (!deleteSubmitting) setDeleteDialogOpen(false);
        }}
      />

      <ChangePlanDialog
        open={Boolean(planTarget)}
        tenantId={planTarget?.tenant_id ?? ""}
        businessName={planTarget?.tenant_name ?? planTarget?.tenant_id ?? ""}
        customerEmail={data.email}
        currentPlanCode={planTarget?.active_plan_code}
        currentProvider={planTarget?.active_subscription?.payment_provider}
        onClose={() => setPlanTarget(null)}
        onSuccess={() => {
          setPlanTarget(null);
          void loadDetail();
        }}
      />
    </div>
  );
}
