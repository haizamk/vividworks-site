// pragma: allowlist secret
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { usePlatformStaffAuth } from "@/app/auth/PlatformStaffAuthProvider";
import { StaffFormModal } from "@/components/staff/StaffFormModal";
import {
  AccessDeniedState,
  ActionMenu,
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  useToast,
  type ActionMenuItem,
  type DataTableColumn,
} from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { platformStaffApi } from "@/lib/platformStaffApi";
import { formatRoleLabel, hasPermission } from "@/lib/platformStaffPermissions";
import type {
  ApiError,
  PaginationMeta,
  StaffDetail,
  StaffItem,
  StaffSummary,
} from "@/lib/platformStaffTypes";
import {
  ALL_PERMISSION_CODES,
  PERMISSION_MODULES,
  ROLE_DEFAULT_PERMISSIONS,
  TOTAL_PERMISSION_COUNT,
  findPermissionLabel,
  formatAuditActionLabel,
} from "@/lib/staffPermissionCatalog";

type ActiveTab = "list" | "detail" | "permissions";

type StatusConfirmState = {
  staff: StaffItem;
  action: "deactivate" | "reactivate";
} | null;

type StaffListResponse = {
  data: StaffItem[];
  meta: PaginationMeta & { summary?: StaffSummary };
};

function initialsFor(name?: string | null, email?: string | null): string {
  const source = (name?.trim() || email?.trim() || "AD").toUpperCase();
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`;
  return source.slice(0, 2);
}

function summarizePermissions(staff: StaffItem): { label: string; badge?: string } {
  if (staff.is_protected_super_admin || staff.platform_role === "SUPER_ADMIN") {
    return { label: `Akses Penuh (${TOTAL_PERMISSION_COUNT}/${TOTAL_PERMISSION_COUNT})`, badge: "Dilindungi" };
  }
  const count = staff.permissions_count ?? staff.effective_permissions?.length ?? 0;
  if (staff.has_custom_permissions) {
    return { label: `${count}/${TOTAL_PERMISSION_COUNT} kebenaran`, badge: "Tersuai" };
  }
  return { label: `${count}/${TOTAL_PERMISSION_COUNT} kebenaran`, badge: "Lalai peranan" };
}

export function StaffPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();

  const canView = hasPermission(me, "staff.view") || hasPermission(me, "staff.manage");
  const canMutate = hasPermission(me, "staff.manage");
  const actorIsSuperAdmin = me?.staff.platform_role === "SUPER_ADMIN";

  const [activeTab, setActiveTab] = useState<ActiveTab>("list");

  const [rows, setRows] = useState<StaffItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [summary, setSummary] = useState<StaffSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("created_desc");
  const [page, setPage] = useState(1);

  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [detail, setDetail] = useState<StaffDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [draftPermissions, setDraftPermissions] = useState<string[]>([]);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const group of PERMISSION_MODULES) {
      initial[group.id] = ["customers", "websites", "promotions", "tickets", "staff"].includes(group.id);
    }
    return initial;
  });
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [permConfirmOpen, setPermConfirmOpen] = useState(false);

  const [formModal, setFormModal] = useState<{ open: boolean; mode: "create" | "edit"; staff: StaffItem | null }>({
    open: false,
    mode: "create",
    staff: null,
  });
  const [statusConfirm, setStatusConfirm] = useState<StatusConfirmState>(null);
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  const loadList = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<StaffListResponse>("/staff", {
        per_page: 10,
        page,
        q: search.trim() || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
        sort: sortBy || undefined,
      });
      setRows(res.data);
      setMeta({
        current_page: res.meta.current_page,
        last_page: res.meta.last_page,
        per_page: res.meta.per_page,
        total: res.meta.total,
      });
      if (res.meta.summary) setSummary(res.meta.summary);
      setSelectedStaffId((prev) => prev ?? res.data[0]?.id ?? null);
    } catch (e) {
      setError((e as ApiError).message || "Gagal memuatkan senarai pasukan admin.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, search, roleFilter, statusFilter, sortBy]);

  const loadDetail = useCallback(
    async (staffId: string) => {
      if (!canView || !staffId) return;
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await platformStaffApi.get<{ data: StaffDetail }>(`/staff/${staffId}`);
        setDetail(res.data);
        setDraftPermissions(
          res.data.effective_permissions ?? ROLE_DEFAULT_PERMISSIONS[res.data.platform_role] ?? [],
        );
      } catch (e) {
        setDetailError((e as ApiError).message || "Gagal memuatkan butiran admin.");
        setDetail(null);
      } finally {
        setDetailLoading(false);
      }
    },
    [canView],
  );

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if ((activeTab === "detail" || activeTab === "permissions") && selectedStaffId) {
      void loadDetail(selectedStaffId);
    }
  }, [activeTab, selectedStaffId, loadDetail]);

  const activeStaff = detail && detail.id === selectedStaffId ? detail : null;
  const isTargetProtected = Boolean(
    activeStaff && (activeStaff.is_protected_super_admin || activeStaff.platform_role === "SUPER_ADMIN"),
  );
  const currentEffective = useMemo(
    () =>
      activeStaff?.effective_permissions ??
      (activeStaff ? ROLE_DEFAULT_PERMISSIONS[activeStaff.platform_role] : []),
    [activeStaff],
  );
  const roleDefaults = useMemo(
    () =>
      activeStaff?.role_default_permissions ??
      (activeStaff ? ROLE_DEFAULT_PERMISSIONS[activeStaff.platform_role] : []),
    [activeStaff],
  );

  const permChanges = useMemo(() => {
    const beforeSet = new Set(currentEffective);
    const afterSet = new Set(draftPermissions);
    const added = ALL_PERMISSION_CODES.filter((code) => afterSet.has(code) && !beforeSet.has(code));
    const removed = ALL_PERMISSION_CODES.filter((code) => beforeSet.has(code) && !afterSet.has(code));
    return { added, removed, dirty: added.length > 0 || removed.length > 0 };
  }, [currentEffective, draftPermissions]);

  const computedSummary: StaffSummary = useMemo(() => {
    if (summary) return summary;
    return {
      total: meta?.total ?? rows.length,
      active: rows.filter((r) => r.status === "active").length,
      inactive: rows.filter((r) => r.status !== "active").length,
      super_admins: rows.filter((r) => r.is_protected_super_admin || r.platform_role === "SUPER_ADMIN").length,
      custom_permissions: rows.filter((r) => r.has_custom_permissions).length,
    };
  }, [summary, meta, rows]);

  function openDetail(staff: StaffItem) {
    setSelectedStaffId(staff.id);
    setActiveTab("detail");
  }

  function openPermissions(staff: StaffItem) {
    setSelectedStaffId(staff.id);
    setActiveTab("permissions");
  }

  function togglePermissionCode(code: string) {
    if (!canMutate || isTargetProtected) return;
    setDraftPermissions((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  }

  function toggleModuleAll(moduleId: string, enable: boolean) {
    if (!canMutate || isTargetProtected) return;
    const group = PERMISSION_MODULES.find((g) => g.id === moduleId);
    if (!group) return;
    const codes = group.permissions.map((p) => p.code);
    setDraftPermissions((prev) => {
      const next = new Set(prev);
      for (const code of codes) {
        if (enable) next.add(code);
        else next.delete(code);
      }
      return Array.from(next);
    });
  }

  function selectAllPermissions() {
    if (!canMutate || isTargetProtected) return;
    const grantable = actorIsSuperAdmin
      ? ALL_PERMISSION_CODES
      : ALL_PERMISSION_CODES.filter(
          (code) =>
            (me?.permissions.includes(code) ?? false) &&
            code !== "staff.manage" &&
            code !== "billing.catalog.live.write",
        );
    setDraftPermissions(grantable);
  }

  function clearAllPermissions() {
    if (!canMutate || isTargetProtected) return;
    setDraftPermissions([]);
  }

  function resetPermissionsToRole() {
    if (!canMutate || isTargetProtected) return;
    setDraftPermissions([...roleDefaults]);
  }

  async function confirmSavePermissions() {
    if (!activeStaff || !canMutate || isTargetProtected) return;
    setSavingPermissions(true);
    try {
      await platformStaffApi.put<{ data: StaffItem }>(`/staff/${activeStaff.id}/permissions`, {
        permissions: draftPermissions,
      });
      setPermConfirmOpen(false);
      pushToast({
        tone: "success",
        title: "Kebenaran disimpan",
        description: `Kebenaran individu untuk ${activeStaff.name || activeStaff.email} telah dikemas kini.`,
      });
      await Promise.all([loadList(), loadDetail(activeStaff.id)]);
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal menyimpan kebenaran",
        description: (err as ApiError).message || "Sila cuba semula.",
      });
    } finally {
      setSavingPermissions(false);
    }
  }

  async function executeStatusChange() {
    if (!statusConfirm) return;
    setStatusSubmitting(true);
    const { staff, action } = statusConfirm;
    try {
      await platformStaffApi.post<{ data: StaffItem }>(`/staff/${staff.id}/${action}`);
      pushToast({
        tone: "success",
        title: action === "deactivate" ? "Admin dinyahaktifkan" : "Admin diaktifkan semula",
        description: `${staff.name || staff.email} telah dikemas kini.`,
      });
      setStatusConfirm(null);
      await loadList();
      if (selectedStaffId === staff.id && (activeTab === "detail" || activeTab === "permissions")) {
        await loadDetail(staff.id);
      }
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Tindakan gagal",
        description: (err as ApiError).message || "Tidak dapat mengemas kini status admin.",
      });
    } finally {
      setStatusSubmitting(false);
    }
  }

  function resetFilters() {
    setSearch("");
    setRoleFilter("");
    setStatusFilter("");
    setSortBy("created_desc");
    setPage(1);
  }

  function rowMenuItems(row: StaffItem): ActionMenuItem[] {
    const isProtected = Boolean(row.is_protected_super_admin || row.platform_role === "SUPER_ADMIN");
    const items: ActionMenuItem[] = [
      {
        id: "detail",
        label: "Lihat Butiran",
        icon: <Eye size={14} />,
        onSelect: () => openDetail(row),
      },
      {
        id: "permissions",
        label: isProtected ? "Lihat Kebenaran (Dilindungi)" : canMutate ? "Urus Kebenaran" : "Lihat Kebenaran",
        icon: isProtected ? <Lock size={14} /> : <KeyRound size={14} />,
        onSelect: () => openPermissions(row),
      },
    ];

    if (canMutate && !isProtected) {
      items.push({
        id: "edit",
        label: "Edit Maklumat",
        icon: <UserCog size={14} />,
        onSelect: () => setFormModal({ open: true, mode: "edit", staff: row }),
      });

      if (row.status === "active") {
        items.push({
          id: "deactivate",
          label: "Nyahaktifkan",
          icon: <UserMinus size={14} />,
          tone: "danger",
          separatorBefore: true,
          onSelect: () => setStatusConfirm({ staff: row, action: "deactivate" }),
        });
      } else {
        items.push({
          id: "reactivate",
          label: "Aktifkan Semula",
          icon: <UserCheck size={14} />,
          separatorBefore: true,
          onSelect: () => setStatusConfirm({ staff: row, action: "reactivate" }),
        });
      }
    }

    return items;
  }

  const columns: DataTableColumn<StaffItem>[] = [
    {
      key: "admin",
      header: "Admin",
      render: (row) => (
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${
              row.is_protected_super_admin || row.platform_role === "SUPER_ADMIN"
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/35"
                : "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/25"
            }`}
            aria-hidden="true"
          >
            {initialsFor(row.name, row.email)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-100">{row.name || row.email || "Admin"}</p>
            <p className="truncate text-xs text-slate-400">{row.email ?? "-"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peranan",
      render: (row) => {
        const isProtected = Boolean(row.is_protected_super_admin || row.platform_role === "SUPER_ADMIN");
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                isProtected
                  ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-500/30 bg-slate-500/10 text-slate-200"
              }`}
            >
              {isProtected ? <ShieldCheck size={12} /> : <Shield size={12} />}
              {formatRoleLabel(row.platform_role)}
            </span>
            {isProtected ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                <Lock size={10} />
                Dilindungi
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <StatusBadge status={row.status} category="account" size="sm" />,
    },
    {
      key: "permissions",
      header: "Ringkasan Kebenaran",
      render: (row) => {
        const info = summarizePermissions(row);
        return (
          <div className="space-y-0.5">
            <p className="vw-tabular-nums text-xs font-medium text-slate-200">{info.label}</p>
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                info.badge === "Dilindungi"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : info.badge === "Tersuai"
                    ? "border-cyan-500/30 bg-cyan-500/10 text-cyan-300"
                    : "border-slate-500/25 bg-slate-500/10 text-slate-400"
              }`}
            >
              {info.badge}
            </span>
          </div>
        );
      },
    },
    {
      key: "created_at",
      header: "Tarikh Ditambah",
      render: (row) => (
        <span className="vw-tabular-nums text-xs text-slate-300">{formatDateTime(row.created_at)}</span>
      ),
    },
    {
      key: "last_activity_at",
      header: "Aktiviti Terakhir",
      render: (row) => (
        <span className="vw-tabular-nums text-xs text-slate-400">
          {row.last_activity_at ? formatDateTime(row.last_activity_at) : "Tiada rekod"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Tindakan",
      align: "right",
      render: (row) => (
        <ActionMenu
          triggerLabel={`Tindakan untuk ${row.name || row.email || "admin"}`}
          items={rowMenuItems(row)}
        />
      ),
    },
  ];

  if (!canView) {
    return (
      <AccessDeniedState
        title="Akses Pasukan Admin Dihadkan"
        message="Akaun anda tidak mempunyai kebenaran untuk melihat modul Pasukan Admin."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-emerald-400 uppercase">
            Pentadbiran &amp; Kebenaran
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Pasukan Admin
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {canMutate
              ? "Urus pentadbir GOSME, peranan dan kebenaran individu dengan kawalan perlindungan Super Admin."
              : "Semak senarai pasukan admin dan kebenaran semasa (mod baca sahaja)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              void loadList();
              if (selectedStaffId && (activeTab === "detail" || activeTab === "permissions")) {
                void loadDetail(selectedStaffId);
              }
            }}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-400/20 bg-[#101B2E] px-3.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800/80"
          >
            <RefreshCw size={15} />
            Muat Semula
          </button>
          {canMutate ? (
            <button
              type="button"
              onClick={() => setFormModal({ open: true, mode: "create", staff: null })}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-[#041410] transition-colors hover:bg-emerald-400"
            >
              <Plus size={16} />
              Tambah Admin
            </button>
          ) : null}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Navigasi Pasukan Admin"
        className="flex flex-wrap gap-2 border-b border-slate-400/15 pb-3"
      >
        {(
          [
            { id: "list", label: "Senarai Admin", icon: Users },
            { id: "detail", label: "Butiran Admin", icon: Eye },
            { id: "permissions", label: "Kebenaran Admin", icon: KeyRound },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                active
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-transparent bg-[#101B2E]/70 text-slate-300 hover:border-slate-400/20 hover:text-slate-100"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SENARAI ADMIN */}
      {activeTab === "list" ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <KpiMetricCard
              title="Jumlah Admin"
              value={computedSummary.total}
              description="Semua pentadbir berdaftar"
              icon={<Users size={18} />}
              tone="cyan"
            />
            <KpiMetricCard
              title="Admin Aktif"
              value={computedSummary.active}
              description={`${computedSummary.inactive} tidak aktif`}
              icon={<UserCheck size={18} />}
              tone="emerald"
            />
            <KpiMetricCard
              title="Super Admin"
              value={computedSummary.super_admins}
              description="Akses penuh terlindung"
              icon={<ShieldCheck size={18} />}
              tone="emerald"
            />
            <KpiMetricCard
              title="Kebenaran Tersuai"
              value={computedSummary.custom_permissions}
              description="Konfigurasi individu aktif"
              icon={<KeyRound size={18} />}
              tone="amber"
            />
          </div>

          <section className="rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4 sm:p-5">
            <DataTable
              columns={columns}
              rows={rows}
              rowKey={(row) => row.id}
              loading={loading}
              error={error}
              onRetry={() => void loadList()}
              searchValue={search}
              onSearchChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              searchPlaceholder="Cari nama atau e-mel admin..."
              emptyTitle="Tiada admin ditemui"
              emptyDescription="Tiada rekod pentadbir yang sepadan dengan carian atau penapis semasa."
              pagination={meta}
              onPageChange={(nextPage) => setPage(nextPage)}
              toolbar={
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Tapis mengikut peranan"
                    value={roleFilter}
                    onChange={(e) => {
                      setRoleFilter(e.target.value);
                      setPage(1);
                    }}
                    className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
                  >
                    <option value="">Semua Peranan</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                    <option value="ADMIN">Admin</option>
                    <option value="BILLING_ADMIN">Admin Bil</option>
                    <option value="SUPPORT">Sokongan</option>
                  </select>

                  <select
                    aria-label="Tapis mengikut status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
                  >
                    <option value="">Semua Status</option>
                    <option value="active">Aktif</option>
                    <option value="inactive">Tidak Aktif</option>
                  </select>

                  <select
                    aria-label="Susun senarai admin"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    className="min-h-10 rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-200 focus:border-emerald-400/60 focus:outline-none"
                  >
                    <option value="created_desc">Terbaru Ditambah</option>
                    <option value="created_asc">Terlama Ditambah</option>
                    <option value="name_asc">Nama A-Z</option>
                    <option value="name_desc">Nama Z-A</option>
                  </select>

                  {search || roleFilter || statusFilter || sortBy !== "created_desc" ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-xl border border-slate-400/20 px-3 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5"
                    >
                      <RotateCcw size={13} />
                      Set Semula
                    </button>
                  ) : null}
                </div>
              }
              renderMobileCard={(row) => {
                const isProtected = Boolean(row.is_protected_super_admin || row.platform_role === "SUPER_ADMIN");
                const info = summarizePermissions(row);
                return (
                  <article className="space-y-3 rounded-2xl border border-slate-400/15 bg-[#0B1324] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-xl text-xs font-bold ${
                            isProtected
                              ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/35"
                              : "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/25"
                          }`}
                        >
                          {initialsFor(row.name, row.email)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-100">
                            {row.name || row.email || "Admin"}
                          </p>
                          <p className="truncate text-xs text-slate-400">{row.email ?? "-"}</p>
                        </div>
                      </div>
                      <ActionMenu
                        triggerLabel={`Tindakan untuk ${row.name || row.email || "admin"}`}
                        items={rowMenuItems(row)}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isProtected
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                            : "border-slate-500/30 bg-slate-500/10 text-slate-200"
                        }`}
                      >
                        {isProtected ? <ShieldCheck size={11} /> : <Shield size={11} />}
                        {formatRoleLabel(row.platform_role)}
                      </span>
                      <StatusBadge status={row.status} category="account" size="sm" />
                      {isProtected ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                          <Lock size={10} />
                          Dilindungi
                        </span>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-slate-400/10 pt-3 text-xs">
                      <div>
                        <p className="text-[11px] text-slate-500">Kebenaran</p>
                        <p className="font-medium text-slate-200">{info.label}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Ditambah</p>
                        <p className="font-medium text-slate-200">{formatDateTime(row.created_at)}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openDetail(row)}
                        className="flex-1 cursor-pointer rounded-xl border border-slate-400/20 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/5"
                      >
                        Butiran
                      </button>
                      <button
                        type="button"
                        onClick={() => openPermissions(row)}
                        className="flex-1 cursor-pointer rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                      >
                        {isProtected ? "Lihat Kebenaran" : "Kebenaran"}
                      </button>
                    </div>
                  </article>
                );
              }}
            />
          </section>
        </div>
      ) : null}

      {/* TAB 2: BUTIRAN ADMIN */}
      {activeTab === "detail" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="detail-staff-select" className="text-xs font-semibold text-slate-300">
                Pilih Admin:
              </label>
              <select
                id="detail-staff-select"
                value={selectedStaffId ?? ""}
                onChange={(e) => setSelectedStaffId(e.target.value || null)}
                className="min-h-10 min-w-[240px] rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
              >
                {rows.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name || item.email} ({formatRoleLabel(item.platform_role)})
                  </option>
                ))}
              </select>
            </div>
            {activeStaff ? (
              <div className="flex flex-wrap gap-2">
                {canMutate && !isTargetProtected ? (
                  <button
                    type="button"
                    onClick={() => setFormModal({ open: true, mode: "edit", staff: activeStaff })}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/25 px-3.5 text-xs font-semibold text-slate-200 hover:bg-white/5"
                  >
                    <UserCog size={14} />
                    Edit Maklumat
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setActiveTab("permissions")}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-semibold text-[#041410] hover:bg-emerald-400"
                >
                  <KeyRound size={14} />
                  {isTargetProtected ? "Lihat Kebenaran" : canMutate ? "Urus Kebenaran" : "Lihat Kebenaran"}
                </button>
              </div>
            ) : null}
          </div>

          {!selectedStaffId ? (
            <EmptyState
              title="Tiada admin dipilih"
              description="Pilih seorang admin daripada senarai untuk melihat profil dan ringkasan kebenarannya."
            />
          ) : detailLoading ? (
            <LoadingSkeleton variant="cards" rows={3} label="Memuatkan butiran admin..." />
          ) : detailError ? (
            <ErrorState message={detailError} onRetry={() => void loadDetail(selectedStaffId)} />
          ) : activeStaff ? (
            <div className="grid gap-5 lg:grid-cols-3">
              <div className="space-y-5 lg:col-span-2">
                {isTargetProtected ? (
                  <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-100">
                    <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-300" />
                    <div>
                      <p className="font-semibold text-emerald-200">Akaun Super Admin Terlindung</p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                        Akaun ini sentiasa memegang akses penuh sistem. Ia tidak boleh dipadam, dinyahaktifkan,
                        diturunkan pangkat atau ditarik balik kebenarannya melalui operasi biasa.
                      </p>
                    </div>
                  </div>
                ) : null}

                <section className="rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-400/15 pb-4">
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`grid size-12 shrink-0 place-items-center rounded-2xl text-sm font-bold ${
                          isTargetProtected
                            ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/35"
                            : "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/25"
                        }`}
                      >
                        {initialsFor(activeStaff.name, activeStaff.email)}
                      </span>
                      <div>
                        <h2 className="text-lg font-bold text-slate-50">
                          {activeStaff.name || activeStaff.email}
                        </h2>
                        <p className="text-sm text-slate-400">{activeStaff.email}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={activeStaff.status} category="account" />
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-500/30 bg-slate-500/15 px-2.5 py-0.5 text-xs font-semibold text-slate-100">
                        {isTargetProtected ? <ShieldCheck size={12} className="text-emerald-300" /> : <Shield size={12} />}
                        {formatRoleLabel(activeStaff.platform_role)}
                      </span>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
                      <dt className="text-[11px] font-medium text-slate-400">Tarikh Ditambah</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-100">
                        {formatDateTime(activeStaff.created_at)}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
                      <dt className="text-[11px] font-medium text-slate-400">Aktiviti Terakhir</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-100">
                        {activeStaff.last_activity_at ? formatDateTime(activeStaff.last_activity_at) : "Tiada rekod aktiviti"}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
                      <dt className="text-[11px] font-medium text-slate-400">Ditambah Oleh</dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-100">
                        {activeStaff.created_by?.name || activeStaff.created_by?.email || "Bootstrap / Sistem"}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] p-3.5">
                      <dt className="text-[11px] font-medium text-slate-400">Jumlah Kebenaran Aktif</dt>
                      <dd className="mt-1 text-sm font-semibold text-emerald-300">
                        {currentEffective.length} daripada {TOTAL_PERMISSION_COUNT} kebenaran
                        {activeStaff.has_custom_permissions ? " (Tersuai)" : ""}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-5">
                  <h3 className="text-base font-bold text-slate-50">Ringkasan Kebenaran Mengikut Modul</h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Kebenaran efektif semasa yang dikuatkuasakan oleh backend pada setiap permintaan API.
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {PERMISSION_MODULES.map((group) => {
                      const activeCount = group.alwaysEnabled
                        ? 1
                        : group.permissions.filter((p) => currentEffective.includes(p.code)).length;
                      const totalCount = group.alwaysEnabled ? 1 : group.permissions.length;
                      return (
                        <div
                          key={group.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-400/15 bg-[#0B1324] px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-100">{group.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {group.alwaysEnabled
                                ? "Akses asas"
                                : `${activeCount}/${totalCount} kebenaran`}
                            </p>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              activeCount === totalCount
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : activeCount > 0
                                  ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                                  : "border-slate-500/25 bg-slate-500/10 text-slate-400"
                            }`}
                          >
                            {activeCount === totalCount
                              ? "Penuh"
                              : activeCount > 0
                                ? "Sebahagian"
                                : "Tiada"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-5">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-cyan-300" />
                  <h3 className="text-base font-bold text-slate-50">Aktiviti Audit Terkini</h3>
                </div>
                <p className="mt-1 text-xs text-slate-400">Rekod operasi berkaitan akaun admin ini.</p>

                {activeStaff.recent_activity && activeStaff.recent_activity.length > 0 ? (
                  <ul className="mt-4 space-y-2.5">
                    {activeStaff.recent_activity.map((event) => (
                      <li
                        key={event.id}
                        className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-3 text-xs"
                      >
                        <p className="font-semibold text-slate-100">
                          {formatAuditActionLabel(event.action)}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {formatDateTime(event.created_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-400/20 p-4 text-center text-xs text-slate-400">
                    Tiada rekod aktiviti audit direkodkan lagi.
                  </p>
                )}
              </section>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* TAB 3: KEBENARAN ADMIN */}
      {activeTab === "permissions" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="perm-staff-select" className="text-xs font-semibold text-slate-300">
                Urus Kebenaran Untuk:
              </label>
              <select
                id="perm-staff-select"
                value={selectedStaffId ?? ""}
                onChange={(e) => setSelectedStaffId(e.target.value || null)}
                className="min-h-10 min-w-[240px] rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
              >
                {rows.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name || item.email} ({formatRoleLabel(item.platform_role)})
                  </option>
                ))}
              </select>
            </div>
            {activeStaff ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-slate-400/20 bg-[#0B1324] px-3 py-1 font-semibold text-slate-200">
                  {isTargetProtected ? TOTAL_PERMISSION_COUNT : draftPermissions.length} / {TOTAL_PERMISSION_COUNT} aktif
                </span>
                {permChanges.dirty && !isTargetProtected ? (
                  <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 font-semibold text-amber-300">
                    +{permChanges.added.length} / -{permChanges.removed.length} belum disimpan
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {!selectedStaffId ? (
            <EmptyState
              title="Tiada admin dipilih"
              description="Pilih seorang admin untuk melihat atau mengurus kebenaran individunya."
            />
          ) : detailLoading ? (
            <LoadingSkeleton variant="cards" rows={4} label="Memuatkan matriks kebenaran..." />
          ) : detailError ? (
            <ErrorState message={detailError} onRetry={() => void loadDetail(selectedStaffId)} />
          ) : activeStaff ? (
            <>
              {isTargetProtected ? (
                <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40">
                    <Lock size={18} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-emerald-200">
                      Super Admin Terlindung - Akses Penuh Dikunci
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/85">
                      Polisi keselamatan GOSME menguatkuasakan bahawa{" "}
                      <span className="font-semibold">{activeStaff.name || activeStaff.email}</span>{" "}
                      sentiasa mempunyai semua {TOTAL_PERMISSION_COUNT} kebenaran sistem. Kebenaran tidak boleh
                      ditarik balik, peranan tidak boleh diturunkan dan akaun tidak boleh dipadam atau dinyahaktifkan
                      melalui operasi biasa.
                    </p>
                  </div>
                </div>
              ) : !canMutate ? (
                <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4 text-xs text-cyan-100">
                  <Eye size={16} className="mt-0.5 shrink-0 text-cyan-300" />
                  <span>
                    Mod Baca Sahaja. Akaun anda mempunyai kebenaran melihat pasukan admin tetapi tidak boleh
                    mengubah kebenaran individu.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90 p-4">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={selectAllPermissions}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 size={14} />
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={clearAllPermissions}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-400/25 px-3 text-xs font-semibold text-slate-200 hover:bg-white/5"
                    >
                      <X size={14} />
                      Buang Semua
                    </button>
                    <button
                      type="button"
                      onClick={resetPermissionsToRole}
                      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
                    >
                      <RotateCcw size={14} />
                      Lalai Peranan ({formatRoleLabel(activeStaff.platform_role)})
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!permChanges.dirty || savingPermissions}
                    onClick={() => setPermConfirmOpen(true)}
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-[#041410] transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Save size={15} />
                    Simpan Perubahan
                  </button>
                </div>
              )}

              {/* Accordion Module Matrix */}
              <div className="space-y-3">
                {PERMISSION_MODULES.map((group) => {
                  const isOpen = expandedModules[group.id] ?? false;
                  const effectiveList = isTargetProtected ? ALL_PERMISSION_CODES : draftPermissions;
                  const checkedCount = group.alwaysEnabled
                    ? 1
                    : group.permissions.filter((p) => effectiveList.includes(p.code)).length;
                  const totalInGroup = group.alwaysEnabled ? 1 : group.permissions.length;
                  const allChecked = checkedCount === totalInGroup;

                  return (
                    <section
                      key={group.id}
                      className="overflow-hidden rounded-2xl border border-slate-400/15 bg-[#0F1B30]/90"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedModules((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                          }
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          <span className="text-slate-400">
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-100">{group.title}</p>
                            <p className="truncate text-xs text-slate-400">{group.description}</p>
                          </div>
                        </button>

                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              allChecked
                                ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                                : checkedCount > 0
                                  ? "border-cyan-500/35 bg-cyan-500/15 text-cyan-300"
                                  : "border-slate-500/30 bg-slate-500/10 text-slate-400"
                            }`}
                          >
                            {group.alwaysEnabled
                              ? "Akses Asas"
                              : `${checkedCount}/${totalInGroup}`}
                          </span>
                          {!group.alwaysEnabled && canMutate && !isTargetProtected ? (
                            <button
                              type="button"
                              onClick={() => toggleModuleAll(group.id, !allChecked)}
                              className="cursor-pointer rounded-lg border border-slate-400/20 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/5"
                            >
                              {allChecked ? "Nyahpilih" : "Pilih"}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {isOpen ? (
                        <div className="space-y-2.5 border-t border-slate-400/15 bg-[#0B1324]/70 px-4 py-4 sm:px-5">
                          {group.alwaysEnabled ? (
                            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                              <Check size={14} className="shrink-0 text-emerald-300" />
                              <span>{group.alwaysEnabledNote}</span>
                            </div>
                          ) : (
                            group.permissions.map((perm) => {
                              const checked = effectiveList.includes(perm.code);
                              const isRoleDefault = roleDefaults.includes(perm.code);
                              const disabled = isTargetProtected || !canMutate;
                              const changedFromDefault = !isTargetProtected && checked !== isRoleDefault;

                              return (
                                <label
                                  key={perm.code}
                                  className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                                    checked
                                      ? "border-emerald-500/30 bg-emerald-500/[0.07]"
                                      : "border-slate-400/15 bg-[#0F1B30]/70"
                                  } ${disabled ? "cursor-not-allowed opacity-90" : "cursor-pointer hover:border-emerald-400/40"}`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={disabled}
                                    onChange={() => togglePermissionCode(perm.code)}
                                    className="mt-0.5 size-4 shrink-0 accent-emerald-500 disabled:cursor-not-allowed"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-xs font-semibold text-slate-100">
                                        {perm.label}
                                      </span>
                                      {perm.sensitive ? (
                                        <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                                          Sensitif
                                        </span>
                                      ) : null}
                                      {isTargetProtected ? (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                                          <Lock size={9} />
                                          Dikunci
                                        </span>
                                      ) : changedFromDefault ? (
                                        <span className="rounded-full border border-cyan-500/35 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                                          {checked ? "Ditambah individu" : "Ditarik balik"}
                                        </span>
                                      ) : isRoleDefault ? (
                                        <span className="rounded-full border border-slate-500/25 bg-slate-500/10 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                                          Lalai peranan
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-slate-400">{perm.description}</p>
                                    <p className="mt-1 font-mono text-[10px] text-slate-500">{perm.code}</p>
                                  </div>
                                </label>
                              );
                            })
                          )}

                          {group.unavailableActions && group.unavailableActions.length > 0 ? (
                            <div className="space-y-1.5 pt-1">
                              {group.unavailableActions.map((item) => (
                                <div
                                  key={item.label}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-500/30 bg-slate-900/50 px-3.5 py-2 text-xs text-slate-400"
                                >
                                  <span>{item.label}</span>
                                  <span className="rounded-full border border-slate-500/35 bg-slate-500/15 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                                    {item.reason}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </section>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      ) : null}

      {/* Modal Tambah / Edit Admin */}
      <StaffFormModal
        open={formModal.open}
        mode={formModal.mode}
        staff={formModal.staff}
        actorIsSuperAdmin={actorIsSuperAdmin}
        actorUserId={me?.user.id}
        onClose={() => setFormModal((prev) => ({ ...prev, open: false }))}
        onSuccess={(message) => {
          pushToast({ tone: "success", title: "Berjaya", description: message });
          void loadList();
          if (selectedStaffId && (activeTab === "detail" || activeTab === "permissions")) {
            void loadDetail(selectedStaffId);
          }
        }}
      />

      {/* Dialog Pengesahan Perubahan Kebenaran */}
      {permConfirmOpen && activeStaff ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/80 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingPermissions) setPermConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="perm-confirm-title"
            className="w-full max-w-lg rounded-2xl border border-emerald-500/30 bg-[#0F1B30] shadow-[0_24px_60px_-20px_rgba(2,6,23,0.95)]"
          >
            <div className="flex items-start gap-3 border-b border-slate-400/15 px-6 py-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30">
                <AlertTriangle size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="perm-confirm-title" className="text-lg font-bold text-slate-50">
                  Sahkan Perubahan Kebenaran
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Perubahan ini akan berkuat kuasa pada permintaan API berikutnya untuk{" "}
                  <span className="font-semibold text-slate-200">
                    {activeStaff.name || activeStaff.email}
                  </span>{" "}
                  dan direkodkan dalam Rekod Audit.
                </p>
              </div>
            </div>

            <div className="max-h-72 space-y-4 overflow-y-auto px-6 py-4">
              {permChanges.added.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-emerald-300">
                    Kebenaran Diberikan ({permChanges.added.length})
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {permChanges.added.map((code) => (
                      <li
                        key={code}
                        className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-100"
                      >
                        + {findPermissionLabel(code)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {permChanges.removed.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-rose-300">
                    Kebenaran Ditarik Balik ({permChanges.removed.length})
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {permChanges.removed.map((code) => (
                      <li
                        key={code}
                        className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-100"
                      >
                        - {findPermissionLabel(code)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-400/15 px-6 py-4">
              <button
                type="button"
                disabled={savingPermissions}
                onClick={() => setPermConfirmOpen(false)}
                className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 px-4 text-sm font-medium text-slate-200 hover:bg-white/5 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingPermissions}
                onClick={() => void confirmSavePermissions()}
                className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-[#041410] hover:bg-emerald-400 disabled:opacity-60"
              >
                {savingPermissions ? "Menyimpan..." : "Ya, Simpan Kebenaran"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Dialog Pengesahan Aktifkan / Nyahaktifkan Admin */}
      {statusConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#020817]/80 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !statusSubmitting) setStatusConfirm(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-confirm-title"
            className="w-full max-w-md rounded-2xl border border-slate-400/20 bg-[#0F1B30] shadow-[0_24px_60px_-20px_rgba(2,6,23,0.95)]"
          >
            <div className="flex items-start gap-3 px-6 py-5">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ${
                  statusConfirm.action === "deactivate"
                    ? "bg-rose-500/15 text-rose-300 ring-rose-500/30"
                    : "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
                }`}
              >
                {statusConfirm.action === "deactivate" ? <UserMinus size={18} /> : <UserCheck size={18} />}
              </span>
              <div>
                <h2 id="status-confirm-title" className="text-lg font-bold text-slate-50">
                  {statusConfirm.action === "deactivate"
                    ? "Nyahaktifkan Admin Ini?"
                    : "Aktifkan Semula Admin Ini?"}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {statusConfirm.action === "deactivate"
                    ? `Akses dan semua sesi log masuk aktif bagi ${statusConfirm.staff.name || statusConfirm.staff.email} akan ditamatkan serta-merta.`
                    : `${statusConfirm.staff.name || statusConfirm.staff.email} akan dibenarkan log masuk semula ke GOSME Admin Control Center.`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-400/15 px-6 py-4">
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={() => setStatusConfirm(null)}
                className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 px-4 text-sm font-medium text-slate-200 hover:bg-white/5 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={statusSubmitting}
                onClick={() => void executeStatusChange()}
                className={`min-h-10 cursor-pointer rounded-xl px-5 text-sm font-semibold disabled:opacity-60 ${
                  statusConfirm.action === "deactivate"
                    ? "bg-rose-500 text-white hover:bg-rose-400"
                    : "bg-emerald-500 text-[#041410] hover:bg-emerald-400"
                }`}
              >
                {statusSubmitting
                  ? "Memproses..."
                  : statusConfirm.action === "deactivate"
                    ? "Ya, Nyahaktifkan"
                    : "Ya, Aktifkan"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
