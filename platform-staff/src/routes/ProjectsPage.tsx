// pragma: allowlist secret
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  History,
  Info,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  User as UserIcon,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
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
import {
  CreateWebsiteDialog,
  type CreatedWebsiteRecord,
  type TemplateOption,
} from "./CreateWebsiteDialog";

type PublicationStatus = "published" | "unpublished" | "draft";

type DeletionEligibility = {
  can_delete: boolean;
  can_force_delete?: boolean;
  blocking_reasons: string[];
  force_blocking_reasons?: string[];
  counts: {
    active_publications: number;
    unpublished_publications: number;
    site_releases: number;
    active_generations: number;
    generations: number;
  };
};

type WebsiteRow = {
  project_id: string;
  public_id: string | null;
  tenant_id: string;
  display_name: string;
  selected_template_id: string | null;
  created_at: string | null;
  updated_at: string | null;
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
  } | null;
  owner: {
    id: string;
    name: string | null;
    email: string;
    account_status: string;
  } | null;
  publication_status: PublicationStatus;
  public_url: string | null;
  subdomain_slug: string | null;
  releases_count: number;
  latest_generation_status: string | null;
};

type WebsiteDetail = {
  project_id: string;
  public_id: string | null;
  tenant_id: string;
  display_name: string;
  selected_template_id: string | null;
  created_at: string | null;
  updated_at: string | null;
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
  } | null;
  owner: {
    id: string;
    name: string | null;
    email: string;
    account_status: string;
    email_verified?: boolean;
  } | null;
  members?: Array<{
    user_id: string;
    name: string | null;
    email: string;
    account_status: string;
    role: string;
    joined_at: string | null;
  }>;
  profile?: {
    business_name: string | null;
    primary_email: string | null;
    primary_phone: string | null;
    primary_whatsapp: string | null;
    business_address: string | null;
  } | null;
  publication_status: PublicationStatus;
  publication: {
    id: string;
    slug: string;
    parent_host: string;
    public_url: string | null;
    active_release_id: string | null;
    updated_at: string | null;
  } | null;
  releases_count: number;
  latest_release: {
    id: string;
    total_bytes: number | null;
    created_at: string | null;
  } | null;
  generations_count: number;
  latest_generation: {
    id: string;
    status: string;
    created_at: string | null;
    completed_at: string | null;
  } | null;
  recent_activity?: Array<{
    id: string;
    action: string;
    actor_name: string | null;
    actor_email: string | null;
    reason: string | null;
    slug: string | null;
    created_at: string | null;
  }>;
  deletion_eligibility: DeletionEligibility;
  lifecycle_capabilities?: {
    can_publish: boolean;
    can_unpublish: boolean;
    has_project_status_column: boolean;
  };
};

type SortOption = "created_at:desc" | "created_at:asc" | "updated_at:desc" | "display_name:asc";

const ACTIVITY_LABELS: Record<string, string> = {
  "project.created": "Laman web dicipta",
  "project.updated": "Maklumat laman web dikemas kini",
  "project.published": "Laman web diterbitkan",
  "project.unpublished": "Penerbitan laman web dibatalkan",
  "project.deleted": "Laman web dipadam kekal",
  "support.project.viewed": "Butiran dilihat oleh Sokongan",
};

const PUB_BADGE_MAP: Record<PublicationStatus, { status: string; label: string }> = {
  published: { status: "published", label: "Diterbitkan" },
  unpublished: { status: "suspended", label: "Dibatalkan" },
  draft: { status: "draft", label: "Draf" },
};

function renderGenerationBadge(status: string | null | undefined) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full border border-slate-500/30 bg-slate-500/10 px-2 py-0.5 text-[11px] font-medium text-slate-400">
        Belum Dijana
      </span>
    );
  }
  const key = status.toLowerCase();
  if (key === "completed" || key === "succeeded") {
    return <StatusBadge status="completed" size="sm" label="Penjanaan Selesai" />;
  }
  if (key === "failed") {
    return <StatusBadge status="failed" size="sm" label="Penjanaan Gagal" />;
  }
  if (["queued", "processing", "running"].includes(key)) {
    return <StatusBadge status="generating" size="sm" label="Menjana" />;
  }
  return <StatusBadge status={key} size="sm" />;
}

function formatActivityLabel(action: string): string {
  return ACTIVITY_LABELS[action] ?? action.replaceAll(".", " ");
}

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type PublishWebsiteDialogProps = {
  open: boolean;
  displayName: string;
  existingSlug: string | null;
  submitting: boolean;
  error: string | null;
  onConfirm: (slug: string) => void;
  onCancel: () => void;
};

function PublishWebsiteDialog({
  open,
  displayName,
  existingSlug,
  submitting,
  error,
  onConfirm,
  onCancel,
}: PublishWebsiteDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [slug, setSlug] = useState(existingSlug ?? "");

  useEffect(() => {
    if (open) {
      setSlug(existingSlug ?? "");
    }
  }, [open, existingSlug]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open || dialog.hasAttribute("open")) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
      dialog.returnValue = "";
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (!submitting) onCancel();
      }}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
      }}
      className="m-auto w-[min(94vw,30rem)] rounded-2xl border border-slate-400/25 bg-[#101B2E] p-0 text-slate-100 shadow-2xl"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(slug.trim());
        }}
        className="p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
            >
              <Send size={18} />
            </span>
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-semibold text-slate-50">
                Terbitkan Laman Web
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Laman web <strong className="text-slate-200">{displayName}</strong> akan diaktifkan
                menggunakan keluaran (release) terkini yang tersedia.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            aria-label="Tutup dialog"
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-slate-100"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        ) : null}

        <div className="mt-4">
          <label htmlFor="publish-slug-input" className="block text-xs font-medium text-slate-200">
            Subdomain Penerbitan {!existingSlug ? <span className="text-rose-400">*</span> : null}
          </label>
          <input
            id="publish-slug-input"
            type="text"
            autoComplete="off"
            required={!existingSlug}
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="contoh-kedai"
            className="mt-1.5 h-10 w-full rounded-xl border border-slate-400/25 bg-[#0B1324] px-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/70 focus:outline-none"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Gunakan huruf kecil, nombor dan sempang sahaja. Subdomain sedia ada akan dikekalkan jika tidak diubah.
          </p>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="min-h-10 cursor-pointer rounded-xl border border-slate-400/25 bg-transparent px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/5 disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting || (!existingSlug && !slug.trim())}
            className="min-h-10 cursor-pointer rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Menerbitkan…" : "Terbitkan Sekarang"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export function ProjectsPage() {
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const canView = hasPermission(me, "projects.view");
  const canManage = hasPermission(me, "projects.manage");
  const canDelete = isSuperAdmin(me);
  const staffId = me?.staff.id ?? "";

  const tenantFilter = searchParams.get("tenantId") ?? "";
  const userFilter = searchParams.get("userId") ?? "";

  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get("q") ?? "");
  const [pubFilter, setPubFilter] = useState(searchParams.get("publication_status") ?? "");
  const [genFilter, setGenFilter] = useState(searchParams.get("generation_status") ?? "");
  const [sortOption, setSortOption] = useState<SortOption>("created_at:desc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<WebsiteRow[]>([]);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [publishTarget, setPublishTarget] = useState<WebsiteRow | null>(null);
  const [publishSubmitting, setPublishSubmitting] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [unpublishTarget, setUnpublishTarget] = useState<WebsiteRow | null>(null);
  const [unpublishSubmitting, setUnpublishSubmitting] = useState(false);

  const [deleteCheckLoadingId, setDeleteCheckLoadingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ row: WebsiteRow; eligibility: DeletionEligibility } | null>(null);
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

  const loadWebsites = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{
        data: WebsiteRow[];
        meta: PaginationMeta;
        templates?: TemplateOption[];
      }>("/projects", {
        per_page: 20,
        page,
        q: debouncedQuery || undefined,
        tenant_id: tenantFilter || undefined,
        user_id: userFilter || undefined,
        publication_status: pubFilter || undefined,
        generation_status: genFilter || undefined,
        sort: sortField,
        dir: sortDir,
      });
      setRows(res.data);
      setMeta(res.meta);
      if (Array.isArray(res.templates)) {
        setTemplates(res.templates);
      }
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [canView, debouncedQuery, genFilter, page, pubFilter, sortDir, sortField, tenantFilter, userFilter]);

  useEffect(() => {
    if (!staffId && !canView) return;
    void loadWebsites();
  }, [loadWebsites, staffId, canView]);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      pubFilter ||
      genFilter ||
      tenantFilter ||
      userFilter ||
      sortOption !== "created_at:desc",
  );

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setPubFilter("");
    setGenFilter("");
    setSortOption("created_at:desc");
    setPage(1);
    if (tenantFilter || userFilter) {
      const next = new URLSearchParams(searchParams);
      next.delete("tenantId");
      next.delete("userId");
      setSearchParams(next, { replace: true });
    }
  };

  const clearParamFilter = (key: "tenantId" | "userId") => {
    const next = new URLSearchParams(searchParams);
    next.delete(key);
    setSearchParams(next, { replace: true });
    setPage(1);
  };

  const handleCreated = (website: CreatedWebsiteRecord) => {
    setCreateOpen(false);
    pushToast({
      tone: "success",
      title: "Laman web berjaya ditambah",
      description: `Rekod draf "${website.display_name}" telah diwujudkan.`,
    });
    setPage(1);
    void loadWebsites();
  };

  const handlePublishConfirm = async (slug: string) => {
    if (!publishTarget) return;
    setPublishSubmitting(true);
    setPublishError(null);
    try {
      await platformStaffApi.post(`/projects/${publishTarget.project_id}/publish`, {
        slug: slug || undefined,
        reason: "Diterbitkan melalui konsol admin GOSME",
      });
      pushToast({
        tone: "success",
        title: "Laman web diterbitkan",
        description: `"${publishTarget.display_name}" kini aktif secara awam.`,
      });
      setPublishTarget(null);
      await loadWebsites();
    } catch (e) {
      setPublishError((e as ApiError).message);
    } finally {
      setPublishSubmitting(false);
    }
  };

  const handleUnpublishConfirm = async () => {
    if (!unpublishTarget) return;
    setUnpublishSubmitting(true);
    try {
      await platformStaffApi.post(`/projects/${unpublishTarget.project_id}/unpublish`, {
        reason: "Penerbitan dibatalkan melalui konsol admin GOSME",
      });
      pushToast({
        tone: "warning",
        title: "Penerbitan dibatalkan",
        description: `"${unpublishTarget.display_name}" kini tidak aktif secara awam. Subdomain dikekalkan.`,
      });
      setUnpublishTarget(null);
      await loadWebsites();
    } catch (e) {
      pushToast({
        tone: "error",
        title: "Gagal membatalkan penerbitan",
        description: (e as ApiError).message,
      });
    } finally {
      setUnpublishSubmitting(false);
    }
  };

  const openDeleteFlow = useCallback(
    async (row: WebsiteRow) => {
      setDeleteCheckLoadingId(row.project_id);
      try {
        const res = await platformStaffApi.get<{ data: WebsiteDetail }>(`/projects/${row.project_id}`);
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
      await platformStaffApi.delete(`/projects/${deleteTarget.row.project_id}`, {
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
        title: isForce ? "Laman web dipadam paksa" : "Laman web dipadam kekal",
        description: `Rekod "${deleteTarget.row.display_name}" telah dipadam. Data pelanggan dan Akaun Perniagaan dikekalkan.`,
      });
      setDeleteTarget(null);
      await loadWebsites();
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

  const columns = useMemo<DataTableColumn<WebsiteRow>[]>(
    () => [
      {
        key: "website",
        header: "Laman Web",
        render: (row) => (
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
            >
              <Globe size={16} />
            </span>
            <div className="min-w-0">
              <Link
                to={`/projects/${row.project_id}`}
                className="block truncate font-semibold text-slate-100 transition-colors hover:text-emerald-300"
              >
                {row.display_name || row.project_id}
              </Link>
              {row.public_url ? (
                <a
                  href={row.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 truncate text-xs text-emerald-300 hover:underline"
                >
                  <span className="truncate">{row.public_url.replace(/^https?:\/\//, "")}</span>
                  <ExternalLink size={11} className="shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="truncate text-xs text-slate-500">
                  {row.subdomain_slug ? `${row.subdomain_slug} (luar talian)` : "Belum ada domain"}
                </p>
              )}
              <p className="truncate font-mono text-[10px] text-slate-500">{row.project_id}</p>
            </div>
          </div>
        ),
      },
      {
        key: "owner",
        header: "Pelanggan & Akaun Perniagaan",
        headerClassName: "hidden lg:table-cell",
        cellClassName: "hidden lg:table-cell",
        render: (row) => (
          <div className="min-w-0 space-y-1">
            {row.owner ? (
              <Link
                to={`/users/${row.owner.id}`}
                className="block truncate text-xs font-semibold text-slate-200 hover:text-emerald-300"
              >
                {row.owner.name?.trim() || row.owner.email}
              </Link>
            ) : (
              <span className="block text-xs text-slate-500">Tiada pemilik</span>
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              {row.tenant ? (
                <Link
                  to={`/tenants/${row.tenant.id}`}
                  className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-cyan-300 hover:underline"
                >
                  <Building2 size={11} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">{row.tenant.name}</span>
                </Link>
              ) : (
                <span className="text-[11px] text-slate-500">{row.tenant_id}</span>
              )}
              {row.tenant && row.tenant.status !== "active" ? (
                <StatusBadge status={row.tenant.status} category="account" size="sm" />
              ) : null}
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => {
          const pubMeta = PUB_BADGE_MAP[row.publication_status] ?? PUB_BADGE_MAP.draft;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge
                status={pubMeta.status}
                label={pubMeta.label}
                category="publication"
                size="sm"
              />
              {renderGenerationBadge(row.latest_generation_status)}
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
            <p className="vw-tabular-nums text-xs text-slate-200">{formatDateTime(row.created_at)}</p>
            <p className="vw-tabular-nums text-[11px] text-slate-500">
              Kemas kini: {formatDateTime(row.updated_at ?? row.created_at)}
            </p>
          </div>
        ),
      },
      {
        key: "actions",
        header: "Tindakan",
        align: "right",
        render: (row) => {
          const canPublishRow = canManage && row.publication_status !== "published" && row.releases_count > 0;
          const canUnpublishRow = canManage && row.publication_status === "published";

          return (
            <ActionMenu
              triggerLabel={`Tindakan untuk ${row.display_name || row.project_id}`}
              items={[
                {
                  id: "view",
                  label: "Lihat Butiran",
                  icon: <Eye size={14} />,
                  to: `/projects/${row.project_id}`,
                },
                {
                  id: "owner",
                  label: "Lihat Pelanggan",
                  icon: <UserIcon size={14} />,
                  to: row.owner ? `/users/${row.owner.id}` : undefined,
                  hidden: !row.owner,
                },
                {
                  id: "open-live",
                  label: "Buka Laman Awam",
                  icon: <ExternalLink size={14} />,
                  hidden: !row.public_url,
                  onSelect: () => {
                    if (row.public_url) window.open(row.public_url, "_blank", "noopener,noreferrer");
                  },
                },
                {
                  id: "publish",
                  label: "Terbitkan Laman",
                  icon: <Send size={14} />,
                  hidden: !canPublishRow,
                  onSelect: () => {
                    setPublishError(null);
                    setPublishTarget(row);
                  },
                },
                {
                  id: "unpublish",
                  label: "Batalkan Penerbitan",
                  icon: <EyeOff size={14} />,
                  hidden: !canUnpublishRow,
                  onSelect: () => setUnpublishTarget(row),
                },
                {
                  id: "delete",
                  label: deleteCheckLoadingId === row.project_id ? "Menyemak syarat…" : "Padam Laman Web",
                  icon: <Trash2 size={14} />,
                  tone: "danger",
                  separatorBefore: true,
                  disabled: deleteCheckLoadingId === row.project_id,
                  hidden: !canDelete,
                  onSelect: () => void openDeleteFlow(row),
                },
              ]}
            />
          );
        },
      },
    ],
    [canDelete, canManage, deleteCheckLoadingId, openDeleteFlow],
  );

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Pengurusan Laman Web"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat senarai laman web pelanggan."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.1em] text-emerald-300/90 uppercase">
            Pengurusan Laman Web
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-50">Laman Web</h1>
          <p className="mt-1 text-sm text-slate-400">
            Pantau dan urus semua laman web pelanggan, status penerbitan dan Akaun Perniagaan berkaitan.
          </p>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadWebsites()}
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
              <span>Tambah Laman Web</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-slate-400/15 bg-[#101B2E] p-4 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative block min-w-0 md:col-span-2">
            <span className="sr-only">Cari nama laman, pelanggan atau domain</span>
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
              placeholder="Cari laman, pelanggan atau domain…"
              className="h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400/60 focus:outline-none"
            />
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Penerbitan</span>
            <select
              value={pubFilter}
              onChange={(e) => {
                setPubFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Penerbitan</option>
              <option value="published">Diterbitkan</option>
              <option value="unpublished">Dibatalkan</option>
              <option value="draft">Draf</option>
            </select>
          </label>

          <label className="block min-w-0">
            <span className="sr-only">Penapis Status Penjanaan</span>
            <select
              value={genFilter}
              onChange={(e) => {
                setGenFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-xs font-medium text-slate-100 focus:border-emerald-400/60 focus:outline-none"
            >
              <option value="">Semua Penjanaan</option>
              <option value="completed">Selesai</option>
              <option value="running">Menjana</option>
              <option value="failed">Gagal</option>
              <option value="none">Belum Dijana</option>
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
              <option value="updated_at:desc">Susun: Kemas Kini</option>
              <option value="display_name:asc">Susun: Nama (A–Z)</option>
            </select>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-400/10 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {tenantFilter ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-medium text-cyan-200">
                Akaun Perniagaan: <span className="font-mono">{tenantFilter.slice(0, 8)}…</span>
                <button
                  type="button"
                  onClick={() => clearParamFilter("tenantId")}
                  aria-label="Buang penapis Akaun Perniagaan"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-white/10"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {userFilter ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-200">
                Pelanggan: <span className="font-mono">{userFilter.slice(0, 8)}…</span>
                <button
                  type="button"
                  onClick={() => clearParamFilter("userId")}
                  aria-label="Buang penapis Pelanggan"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-white/10"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ) : null}
            {meta ? (
              <span className="vw-tabular-nums text-xs text-slate-400">
                {meta.total} laman web ditemui
              </span>
            ) : null}
          </div>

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
        rowKey={(row) => row.project_id}
        loading={loading}
        error={error}
        onRetry={() => void loadWebsites()}
        pagination={meta}
        onPageChange={setPage}
        caption="Senarai laman web pelanggan GOSME"
        emptyTitle="Tiada laman web ditemui"
        emptyDescription="Tiada rekod laman web sepadan dengan carian atau penapis semasa."
        renderMobileCard={(row) => {
          const pubMeta = PUB_BADGE_MAP[row.publication_status] ?? PUB_BADGE_MAP.draft;
          const canPublishRow = canManage && row.publication_status !== "published" && row.releases_count > 0;
          const canUnpublishRow = canManage && row.publication_status === "published";

          return (
            <div className="min-w-0 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300"
                  >
                    <Globe size={16} />
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/projects/${row.project_id}`}
                      className="block truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                    >
                      {row.display_name || row.project_id}
                    </Link>
                    {row.public_url ? (
                      <a
                        href={row.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1 break-all text-xs text-emerald-300 hover:underline"
                      >
                        <span>{row.public_url.replace(/^https?:\/\//, "")}</span>
                        <ExternalLink size={11} className="shrink-0" aria-hidden="true" />
                      </a>
                    ) : (
                      <p className="text-xs text-slate-500">
                        {row.subdomain_slug ? `${row.subdomain_slug} (luar talian)` : "Belum ada domain"}
                      </p>
                    )}
                  </div>
                </div>
                <ActionMenu
                  triggerLabel={`Tindakan untuk ${row.display_name || row.project_id}`}
                  items={[
                    { id: "view", label: "Lihat Butiran", icon: <Eye size={14} />, to: `/projects/${row.project_id}` },
                    {
                      id: "owner",
                      label: "Lihat Pelanggan",
                      icon: <UserIcon size={14} />,
                      to: row.owner ? `/users/${row.owner.id}` : undefined,
                      hidden: !row.owner,
                    },
                    {
                      id: "publish",
                      label: "Terbitkan Laman",
                      icon: <Send size={14} />,
                      hidden: !canPublishRow,
                      onSelect: () => {
                        setPublishError(null);
                        setPublishTarget(row);
                      },
                    },
                    {
                      id: "unpublish",
                      label: "Batalkan Penerbitan",
                      icon: <EyeOff size={14} />,
                      hidden: !canUnpublishRow,
                      onSelect: () => setUnpublishTarget(row),
                    },
                    {
                      id: "delete",
                      label: "Padam Laman Web",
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
                  status={pubMeta.status}
                  label={pubMeta.label}
                  category="publication"
                  size="sm"
                />
                {renderGenerationBadge(row.latest_generation_status)}
              </div>

              <div className="grid grid-cols-1 gap-1.5 border-t border-slate-400/10 pt-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Pelanggan</span>
                  {row.owner ? (
                    <Link to={`/users/${row.owner.id}`} className="truncate font-medium text-slate-200 hover:text-emerald-300">
                      {row.owner.name?.trim() || row.owner.email}
                    </Link>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Akaun Perniagaan</span>
                  {row.tenant ? (
                    <Link to={`/tenants/${row.tenant.id}`} className="truncate font-medium text-cyan-300 hover:underline">
                      {row.tenant.name}
                    </Link>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-400/10 pt-2 text-[11px] text-slate-500">
                <span>Dicipta: {formatDateTime(row.created_at)}</span>
                <Link to={`/projects/${row.project_id}`} className="font-semibold text-emerald-300 hover:text-emerald-200">
                  Butiran →
                </Link>
              </div>
            </div>
          );
        }}
      />

      <CreateWebsiteDialog
        open={createOpen}
        initialTenantId={tenantFilter}
        templates={templates}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />

      <PublishWebsiteDialog
        open={Boolean(publishTarget)}
        displayName={publishTarget?.display_name ?? ""}
        existingSlug={publishTarget?.subdomain_slug ?? null}
        submitting={publishSubmitting}
        error={publishError}
        onConfirm={(slug) => void handlePublishConfirm(slug)}
        onCancel={() => {
          if (!publishSubmitting) {
            setPublishTarget(null);
            setPublishError(null);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(unpublishTarget)}
        tone="warning"
        title="Batalkan Penerbitan Laman Web"
        description={`Adakah anda pasti mahu membatalkan penerbitan "${unpublishTarget?.display_name ?? ""}"?`}
        consequences={[
          "Laman web tidak lagi boleh diakses secara awam pada subdomain sedia ada.",
          "Pendaftaran subdomain, sejarah keluaran dan data Akaun Perniagaan dikekalkan.",
          "Laman web boleh diterbitkan semula pada bila-bila masa.",
        ]}
        confirmLabel="Batalkan Penerbitan"
        loading={unpublishSubmitting}
        onConfirm={() => void handleUnpublishConfirm()}
        onCancel={() => {
          if (!unpublishSubmitting) setUnpublishTarget(null);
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
            ? "Padam Laman Web Secara Kekal"
            : deleteTarget?.eligibility.can_force_delete
              ? "Padam Paksa Secara Kekal (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          deleteTarget?.eligibility.can_delete
            ? `Rekod laman web "${deleteTarget.row.display_name}" akan dipadam secara kekal. Data pelanggan dan Akaun Perniagaan tidak akan dipadam.`
            : deleteTarget?.eligibility.can_force_delete
              ? `Laman web "${deleteTarget.row.display_name}" mempunyai sejarah penjanaan/penerbitan. Sebagai Super Admin, semua rekod anak berkaitan akan dipadam secara kekal dan subdomain akan dinyahaktif.`
              : `Laman web "${deleteTarget?.row.display_name ?? ""}" tidak boleh dipadam secara kekal kerana kebergantungan berikut masih wujud.`
        }
        consequences={
          deleteTarget?.eligibility.can_delete
            ? [
                "Tiada rekod penerbitan aktif, subdomain, keluaran atau penjanaan kandungan.",
                "Tindakan ini tidak boleh dibatalkan dan direkodkan dalam log audit.",
              ]
            : deleteTarget?.eligibility.can_force_delete
              ? [
                  ...deleteTarget.eligibility.blocking_reasons,
                  "Semua sejarah penjanaan, keluaran (release) dan rekod subdomain laman ini akan dipadam kekal.",
                  "Data pelanggan dan Akaun Perniagaan sentiasa dipelihara.",
                ]
              : [
                  ...(deleteTarget?.eligibility.force_blocking_reasons ??
                    deleteTarget?.eligibility.blocking_reasons ??
                    []),
                  "Data pelanggan dan Akaun Perniagaan sentiasa dipelihara.",
                ]
        }
        requireConfirmText={
          deleteTarget?.eligibility.can_delete || deleteTarget?.eligibility.can_force_delete
            ? deleteTarget.row.display_name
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
              : deleteTarget?.row.publication_status === "published"
                ? "Batalkan Penerbitan Sebaliknya"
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
          } else if (deleteTarget.row.publication_status === "published") {
            const target = deleteTarget.row;
            setDeleteTarget(null);
            setUnpublishTarget(target);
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

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { me } = usePlatformStaffAuth();
  const { pushToast } = useToast();

  const canView = hasPermission(me, "projects.view");
  const canManage = hasPermission(me, "projects.manage");
  const canDelete = isSuperAdmin(me);

  const [data, setData] = useState<WebsiteDetail | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const [publishOpen, setPublishOpen] = useState(false);
  const [publishSubmitting, setPublishSubmitting] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const [unpublishSubmitting, setUnpublishSubmitting] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!projectId || !canView) return;
    setLoading(true);
    setError(null);
    try {
      const res = await platformStaffApi.get<{ data: WebsiteDetail }>(`/projects/${projectId}`);
      setData(res.data);
      setDisplayName(res.data.display_name ?? "");
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setLoading(false);
    }
  }, [canView, projectId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  if (!canView) {
    return (
      <AccessDeniedState
        title="Tiada Akses Butiran Laman Web"
        message="Peranan anda tidak mempunyai kebenaran untuk melihat butiran laman web ini."
      />
    );
  }

  if (loading && !data) {
    return <LoadingSkeleton variant="page" label="Memuatkan butiran laman web…" />;
  }

  if (error && !data) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Laman Web</span>
        </Link>
        <ErrorState message={error} onRetry={() => void loadDetail()} />
      </div>
    );
  }

  if (!data) return null;

  const pubMeta = PUB_BADGE_MAP[data.publication_status] ?? PUB_BADGE_MAP.draft;
  const eligibility = data.deletion_eligibility;
  const canPublish = canManage && data.releases_count > 0 && data.publication_status !== "published";
  const canUnpublish = canManage && data.publication_status === "published";
  const recentActivity = data.recent_activity ?? [];

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !displayName.trim()) return;
    setSavingName(true);
    try {
      await platformStaffApi.patch(`/projects/${projectId}`, {
        display_name: displayName.trim(),
      });
      pushToast({
        tone: "success",
        title: "Maklumat dikemas kini",
        description: "Nama laman web berjaya disimpan.",
      });
      await loadDetail();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal mengemas kini",
        description: (err as ApiError).message,
      });
    } finally {
      setSavingName(false);
    }
  };

  const handlePublishConfirm = async (slug: string) => {
    if (!projectId) return;
    setPublishSubmitting(true);
    setPublishError(null);
    try {
      await platformStaffApi.post(`/projects/${projectId}/publish`, {
        slug: slug || undefined,
        reason: "Diterbitkan melalui halaman butiran laman web",
      });
      pushToast({
        tone: "success",
        title: "Laman web diterbitkan",
        description: `"${data.display_name}" kini aktif secara awam.`,
      });
      setPublishOpen(false);
      await loadDetail();
    } catch (err) {
      setPublishError((err as ApiError).message);
    } finally {
      setPublishSubmitting(false);
    }
  };

  const handleUnpublishConfirm = async () => {
    if (!projectId) return;
    setUnpublishSubmitting(true);
    try {
      await platformStaffApi.post(`/projects/${projectId}/unpublish`, {
        reason: "Penerbitan dibatalkan melalui halaman butiran laman web",
      });
      pushToast({
        tone: "warning",
        title: "Penerbitan dibatalkan",
        description: `"${data.display_name}" kini tidak aktif secara awam.`,
      });
      setUnpublishOpen(false);
      await loadDetail();
    } catch (err) {
      pushToast({
        tone: "error",
        title: "Gagal membatalkan penerbitan",
        description: (err as ApiError).message,
      });
    } finally {
      setUnpublishSubmitting(false);
    }
  };

  const handleSafeDeleteConfirm = async (reason?: string) => {
    if (!projectId) return;
    const isForce = !eligibility.can_delete && Boolean(eligibility.can_force_delete);
    if (!eligibility.can_delete && !isForce) return;
    setDeleteSubmitting(true);
    try {
      await platformStaffApi.delete(`/projects/${projectId}`, {
        ...(isForce ? { force: true } : {}),
        reason:
          reason && reason.trim().length > 0
            ? reason.trim()
            : isForce
              ? "Pemadaman paksa Super Admin melalui halaman butiran laman web"
              : "Pemadaman kekal selamat melalui halaman butiran laman web",
      });
      pushToast({
        tone: "success",
        title: isForce ? "Laman web dipadam paksa" : "Laman web dipadam kekal",
        description: `Rekod "${data.display_name}" telah dipadam. Pelanggan dan Akaun Perniagaan dikekalkan.`,
      });
      navigate("/projects");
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
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-emerald-300"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Kembali ke Senarai Laman Web</span>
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
              className="grid size-14 shrink-0 place-items-center rounded-2xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
            >
              <Globe size={24} />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-slate-50 sm:text-2xl">
                {data.display_name || data.project_id}
              </h1>
              {data.publication?.public_url ? (
                <a
                  href={data.publication.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-sm text-emerald-300 hover:underline"
                >
                  <span>{data.publication.public_url}</span>
                  <ExternalLink size={14} className="shrink-0" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-1 break-all text-sm text-slate-400">
                  {data.publication?.slug
                    ? `Subdomain tersimpan: ${data.publication.slug}.${data.publication.parent_host} (luar talian)`
                    : "Belum mempunyai domain awam"}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={pubMeta.status} label={pubMeta.label} category="publication" />
                {renderGenerationBadge(data.latest_generation?.status)}
                {data.tenant ? (
                  <StatusBadge
                    status={data.tenant.status}
                    category="account"
                    size="sm"
                    label={`Akaun Perniagaan: ${data.tenant.status === "active" ? "Aktif" : data.tenant.status === "suspended" ? "Digantung" : data.tenant.status}`}
                  />
                ) : null}
                {data.owner ? (
                  <StatusBadge
                    status={data.owner.account_status}
                    category="account"
                    size="sm"
                    label={`Pelanggan: ${data.owner.account_status === "active" ? "Aktif" : "Digantung"}`}
                  />
                ) : null}
              </div>
            </div>
          </div>

          {canManage ? (
            <div className="flex flex-wrap items-center gap-2.5">
              {canUnpublish ? (
                <button
                  type="button"
                  onClick={() => setUnpublishOpen(true)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
                >
                  <EyeOff size={15} aria-hidden="true" />
                  <span>Batalkan Penerbitan</span>
                </button>
              ) : null}

              {canPublish ? (
                <button
                  type="button"
                  onClick={() => {
                    setPublishError(null);
                    setPublishOpen(true);
                  }}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
                >
                  <Send size={15} aria-hidden="true" />
                  <span>Terbitkan Laman</span>
                </button>
              ) : null}

              {canDelete ? (
                <button
                  type="button"
                  onClick={() => setDeleteOpen(true)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition-colors hover:bg-rose-500/20"
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Padam Kekal</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      {/* Detail Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Card 1: Website Metadata & Edit */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <h2 className="text-sm font-semibold text-slate-100">Maklumat Laman Web</h2>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">ID Laman Web</dt>
              <dd className="mt-1 break-all font-mono text-slate-200">{data.project_id}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Templat Asas</dt>
              <dd className="mt-1 text-slate-200">{data.selected_template_id ?? "—"}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Tarikh Dicipta</dt>
              <dd className="vw-tabular-nums mt-1 text-slate-200">{formatDateTime(data.created_at)}</dd>
            </div>
            <div className="rounded-xl border border-slate-400/10 bg-[#0B1324] px-3.5 py-2.5">
              <dt className="text-slate-500">Kemas Kini Terakhir</dt>
              <dd className="vw-tabular-nums mt-1 text-slate-200">{formatDateTime(data.updated_at ?? data.created_at)}</dd>
            </div>
          </dl>

          {canManage ? (
            <form onSubmit={(e) => void handleSaveName(e)} className="mt-5 space-y-3 border-t border-slate-400/15 pt-4">
              <label className="block text-xs font-medium text-slate-300">
                Kemas Kini Nama Laman Web
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1.5 min-h-10 w-full rounded-xl border border-slate-400/20 bg-[#0B1324] px-3 text-sm text-slate-100 focus:border-emerald-400/60 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={savingName || !displayName.trim()}
                className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-50"
              >
                <Save size={14} aria-hidden="true" />
                <span>{savingName ? "Menyimpan…" : "Simpan Nama"}</span>
              </button>
            </form>
          ) : null}
        </section>

        {/* Card 2: Owner & Business Account */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex items-center gap-2">
            <Building2 size={16} className="text-cyan-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">Pemilik & Akaun Perniagaan</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Pelanggan / Pemilik
              </p>
              {data.owner ? (
                <div className="mt-2 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/users/${data.owner.id}`}
                      className="truncate text-sm font-semibold text-slate-100 hover:text-emerald-300"
                    >
                      {data.owner.name?.trim() || data.owner.email}
                    </Link>
                    <StatusBadge status={data.owner.account_status} category="account" size="sm" />
                  </div>
                  <p className="break-all text-xs text-slate-400">{data.owner.email}</p>
                  <Link
                    to={`/users/${data.owner.id}`}
                    className="inline-flex text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                  >
                    Lihat Profil Pelanggan →
                  </Link>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Tiada rekod pemilik ditemui.</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Akaun Perniagaan
              </p>
              {data.tenant ? (
                <div className="mt-2 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/tenants/${data.tenant.id}`}
                      className="truncate text-sm font-semibold text-slate-100 hover:text-cyan-300"
                    >
                      {data.tenant.name}
                    </Link>
                    <StatusBadge status={data.tenant.status} category="account" size="sm" />
                  </div>
                  <p className="font-mono text-xs text-slate-400">{data.tenant.slug}</p>
                  <Link
                    to={`/tenants/${data.tenant.id}`}
                    className="inline-flex text-xs font-semibold text-cyan-300 hover:text-cyan-200"
                  >
                    Lihat Akaun Perniagaan →
                  </Link>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">{data.tenant_id}</p>
              )}
            </div>
          </div>
        </section>

        {/* Card 3: Publication & Generation Lifecycle */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-2">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-emerald-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">Status Penerbitan & Penjanaan</h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs">
              <p className="text-slate-500">Status Penerbitan</p>
              <div className="mt-2">
                <StatusBadge status={pubMeta.status} label={pubMeta.label} category="publication" />
              </div>
              <p className="mt-2 text-slate-400">
                Keluaran (release): <strong className="vw-tabular-nums text-slate-200">{data.releases_count}</strong>
                {data.latest_release?.total_bytes
                  ? ` · Terkini: ${formatBytes(data.latest_release.total_bytes)}`
                  : ""}
              </p>
              {data.latest_release?.created_at ? (
                <p className="mt-1 text-[11px] text-slate-500">
                  Release terkini: {formatDateTime(data.latest_release.created_at)}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-slate-400/15 bg-[#0B1324] p-4 text-xs">
              <p className="text-slate-500">Status Penjanaan Terkini</p>
              <div className="mt-2">{renderGenerationBadge(data.latest_generation?.status)}</div>
              <p className="mt-2 text-slate-400">
                Jumlah penjanaan: <strong className="vw-tabular-nums text-slate-200">{data.generations_count}</strong>
              </p>
              {data.latest_generation?.created_at ? (
                <p className="mt-1 text-[11px] text-slate-500">
                  Terkini: {formatDateTime(data.latest_generation.created_at)}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3 text-xs text-slate-300">
            <Info size={15} className="mt-0.5 shrink-0 text-cyan-300" aria-hidden="true" />
            <span>
              Skema semasa tidak mempunyai kolum status aktif/nyahaktif khusus pada jadual projek.
              Kawalan capaian awam laman web dilakukan melalui <strong className="text-slate-100">Terbitkan / Batalkan Penerbitan</strong>,
              manakala penggantungan akaun diurus pada halaman Pelanggan atau Akaun Perniagaan.
              {data.releases_count === 0 ? " Laman web ini belum mempunyai keluaran (release) untuk diterbitkan." : ""}
            </span>
          </div>
        </section>

        {/* Card 4: Related Audit Activity */}
        <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)]">
          <div className="flex items-center gap-2">
            <History size={16} className="text-amber-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-100">Aktiviti Berkaitan</h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="Tiada Aktiviti Direkodkan"
                description="Belum ada log audit yang direkodkan bagi laman web ini."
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

        {/* Card 5: Safe Delete Policy */}
        {canManage ? (
          <section className="min-w-0 rounded-2xl border border-slate-400/15 bg-[#101B2E] p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.7)] lg:col-span-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-100">Polisi Pemadaman Selamat</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Pemadaman kekal laman web tidak pernah memadam data pelanggan atau Akaun Perniagaan.
                  Laman web yang sedang diterbitkan atau mempunyai sejarah keluaran/penjanaan akan disekat.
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

      <PublishWebsiteDialog
        open={publishOpen}
        displayName={data.display_name}
        existingSlug={data.publication?.slug ?? null}
        submitting={publishSubmitting}
        error={publishError}
        onConfirm={(slug) => void handlePublishConfirm(slug)}
        onCancel={() => {
          if (!publishSubmitting) {
            setPublishOpen(false);
            setPublishError(null);
          }
        }}
      />

      <ConfirmDialog
        open={unpublishOpen}
        tone="warning"
        title="Batalkan Penerbitan Laman Web"
        description={`Adakah anda pasti mahu membatalkan penerbitan "${data.display_name}"?`}
        consequences={[
          "Laman web akan dihentikan daripada capaian awam buat sementara waktu.",
          "Subdomain, rekod keluaran dan data pelanggan kekal tersimpan.",
        ]}
        confirmLabel="Batalkan Penerbitan"
        loading={unpublishSubmitting}
        onConfirm={() => void handleUnpublishConfirm()}
        onCancel={() => {
          if (!unpublishSubmitting) setUnpublishOpen(false);
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        tone={eligibility.can_delete || eligibility.can_force_delete ? "danger" : "warning"}
        title={
          eligibility.can_delete
            ? "Padam Laman Web Secara Kekal"
            : eligibility.can_force_delete
              ? "Padam Paksa Secara Kekal (Super Admin)"
              : "Pemadaman Kekal Disekat (Polisi Selamat)"
        }
        description={
          eligibility.can_delete
            ? `Rekod laman web "${data.display_name}" akan dipadam secara kekal.`
            : eligibility.can_force_delete
              ? `Laman web "${data.display_name}" mempunyai sejarah penjanaan/penerbitan. Sebagai Super Admin, semua rekod anak berkaitan akan dipadam kekal dan subdomain akan dinyahaktif.`
              : `Laman web "${data.display_name}" tidak boleh dipadam secara kekal kerana kebergantungan berikut masih wujud.`
        }
        consequences={
          eligibility.can_delete
            ? [
                "Tiada penerbitan aktif, subdomain, keluaran atau penjanaan kandungan.",
                "Data pelanggan dan Akaun Perniagaan tidak akan terjejas.",
              ]
            : eligibility.can_force_delete
              ? [
                  ...eligibility.blocking_reasons,
                  "Semua sejarah penjanaan, keluaran (release) dan rekod subdomain laman ini akan dipadam kekal.",
                  "Data pelanggan dan Akaun Perniagaan sentiasa dipelihara.",
                ]
              : [
                  ...(eligibility.force_blocking_reasons ?? eligibility.blocking_reasons),
                  "Data pelanggan dan Akaun Perniagaan sentiasa dipelihara.",
                ]
        }
        requireConfirmText={
          eligibility.can_delete || eligibility.can_force_delete ? data.display_name : undefined
        }
        requireReason={!eligibility.can_delete && Boolean(eligibility.can_force_delete)}
        confirmLabel={
          eligibility.can_delete
            ? "Padam Kekal"
            : eligibility.can_force_delete
              ? "Padam Paksa Kekal"
              : data.publication_status === "published"
                ? "Batalkan Penerbitan Sebaliknya"
                : "Faham"
        }
        cancelLabel={eligibility.can_delete || eligibility.can_force_delete ? "Batal" : "Tutup"}
        loading={deleteSubmitting}
        onConfirm={(reason) => {
          if (eligibility.can_delete || eligibility.can_force_delete) {
            void handleSafeDeleteConfirm(reason);
          } else if (data.publication_status === "published") {
            setDeleteOpen(false);
            setUnpublishOpen(true);
          } else {
            setDeleteOpen(false);
          }
        }}
        onCancel={() => {
          if (!deleteSubmitting) setDeleteOpen(false);
        }}
      />
    </div>
  );
}
