import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  Globe,
  LayoutGrid,
  Link2,
  List,
  MessageCircle,
  PenLine,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ProjectLiveThumbnail } from "../../components/studio/ProjectLiveThumbnail.tsx";
import { Alert } from "../../components/ui/Alert.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { Modal } from "../../components/ui/Modal.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { cx } from "../../lib/cx.ts";
import { fetchTenantProfile, postOnboarding } from "../../lib/identityApi.ts";
import {
  forceDeleteProject,
  renameProject,
  republishProject,
  restoreProject,
  trashProject,
  unpublishProject,
  type ProjectListItem,
  type ProjectListStatusFilter,
  type ProjectListTypeFilter,
} from "../../lib/projectApi.ts";
import {
  rememberStudioProject,
  studioEditorPath,
  studioPreviewPathForGeneration,
} from "../../lib/studioProjectRoutes.ts";
import { demoUser } from "../demo.ts";
import { StudioShell } from "./Shell.tsx";

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("ms-MY", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function CopyUrlButton({ url, compact = false }: { url: string; compact?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard denial */
    }
  }

  return (
    <button
      type="button"
      onClick={() => void onCopy()}
      title="Salin pautan laman"
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-[#D1D5DB] bg-white font-semibold text-[#111827] transition hover:bg-[#F3F4F6]",
        compact ? "h-8 px-2 text-[11px]" : "h-9 px-3 text-xs",
      )}
    >
      {copied ? (
        <>
          <Check size={12} className="text-[#0B7A5C]" aria-hidden="true" />
          <span>Disalin</span>
        </>
      ) : (
        <>
          <Copy size={12} aria-hidden="true" />
          <span>Salin</span>
        </>
      )}
    </button>
  );
}

export function SitesPage() {
  const [statusTab, setStatusTab] = useState<ProjectListStatusFilter>("all");
  const [typeFilter, setTypeFilter] = useState<ProjectListTypeFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const { state, apiConfigured, authenticated, page, setPage, perPage, hasInProgress, refresh } =
    useBackendProjectList({
      perPage: 12,
      status: statusTab,
      type: typeFilter,
      search: searchQuery,
    });

  const [isFreePlan, setIsFreePlan] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Rename Modal
  const [renameTarget, setRenameTarget] = useState<ProjectListItem | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);

  // Permanent Delete Modal (Recycle Bin)
  const [deleteTarget, setDeleteTarget] = useState<ProjectListItem | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteChecked, setDeleteChecked] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [demoNote, setDemoNote] = useState("Laman ini contoh. Ia belum diterbitkan.");

  const showApiList = apiConfigured && authenticated && state.kind !== "idle";
  const meta = state.kind === "ready" ? state.result.meta : null;
  const counts = meta?.counts ?? {
    all: meta?.total ?? 0,
    live: 0,
    unpublished: 0,
    trash: 0,
  };
  const projects = state.kind === "ready" ? state.result.data : [];
  const starterLimitReached = showApiList && isFreePlan && counts.all >= 1;
  const showPagination = meta !== null && meta.last_page > 1;

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput, setPage]);

  useEffect(() => {
    if (!apiConfigured || !authenticated) return;
    let cancelled = false;
    void (async () => {
      try {
        const profile = await fetchTenantProfile().catch(() => null);
        if (cancelled) return;
        let rawPlan = (profile?.plan_code ?? "").trim().toLowerCase();
        if (!profile?.onboarded || !rawPlan) {
          const onboarding = await postOnboarding().catch(() => null);
          if (cancelled) return;
          rawPlan = (profile?.plan_code ?? onboarding?.plan_code ?? "").trim().toLowerCase();
        }
        if (rawPlan) {
          setIsFreePlan(rawPlan === "starter" || rawPlan === "free");
        }
      } catch {
        /* ignore transient errors */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [apiConfigured, authenticated]);

  // Featured live site for Hybrid 1 spotlight
  const featuredLive = useMemo(() => {
    if (searchQuery !== "" || typeFilter !== "all" || (statusTab !== "all" && statusTab !== "live")) {
      return null;
    }
    return projects.find((p) => Boolean(p.publication?.published && p.publication?.site_url)) ?? null;
  }, [projects, searchQuery, statusTab, typeFilter]);

  async function handleUnpublish(project: ProjectListItem) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Nyahaktifkan "${project.display_name}" sementara? Laman tidak lagi boleh diakses awam tetapi semua data kekal selamat di tab Unpublish.`,
      )
    ) {
      return;
    }
    setBusyId(project.project_id);
    setActionError(null);
    setNotice(null);
    try {
      await unpublishProject(project.project_id);
      setNotice(`"${project.display_name}" telah dipindahkan ke Unpublish.`);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal menyahaktifkan laman.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRepublish(project: ProjectListItem) {
    const slug = project.publication?.slug;
    const releaseId = project.latest_release_id ?? project.publication?.active_release_id;
    if (!slug || !releaseId) {
      rememberStudioProject(project.project_id);
      setActionError(
        "Laman ini belum mempunyai subdomain atau versi terbitan. Sila buka Editor atau Urus Domain untuk memilih subdomain.",
      );
      return;
    }
    setBusyId(project.project_id);
    setActionError(null);
    setNotice(null);
    try {
      const res = await republishProject(project.project_id, slug, releaseId);
      setNotice(`"${project.display_name}" kembali live di ${res.urls.site_url}`);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal menerbitkan semula laman.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleTrash(project: ProjectListItem) {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `Buang "${project.display_name}" ke Recycle Bin? Jika laman sedang live, ia akan dinyahaktifkan daripada awam dan boleh dipulihkan semula bila-bila masa.`,
      )
    ) {
      return;
    }
    setBusyId(project.project_id);
    setActionError(null);
    setNotice(null);
    try {
      const res = await trashProject(project.project_id);
      setNotice(res.message ?? `"${project.display_name}" dipindahkan ke Recycle Bin.`);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal membuang laman ke Recycle Bin.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(project: ProjectListItem) {
    setBusyId(project.project_id);
    setActionError(null);
    setNotice(null);
    try {
      const res = await restoreProject(project.project_id);
      setNotice(res.message ?? `"${project.display_name}" berjaya dipulihkan ke tab Unpublish.`);
      await refresh();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Gagal memulihkan laman.");
    } finally {
      setBusyId(null);
    }
  }

  async function submitRename(e: FormEvent) {
    e.preventDefault();
    if (!renameTarget || renameDraft.trim().length < 2) return;
    setRenameBusy(true);
    setActionError(null);
    try {
      await renameProject(renameTarget.project_id, renameDraft.trim());
      setNotice(`Nama laman dikemas kini kepada "${renameDraft.trim()}".`);
      setRenameTarget(null);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal menukar nama laman.");
    } finally {
      setRenameBusy(false);
    }
  }

  async function submitForceDelete() {
    if (!deleteTarget || !deleteChecked || deleteConfirmText.trim() !== deleteTarget.display_name) {
      return;
    }
    setDeleteBusy(true);
    setActionError(null);
    try {
      const res = await forceDeleteProject(deleteTarget.project_id);
      setNotice(res.message ?? `"${deleteTarget.display_name}" telah dipadam secara kekal.`);
      setDeleteTarget(null);
      setDeleteConfirmText("");
      setDeleteChecked(false);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Gagal memadam laman secara kekal.");
    } finally {
      setDeleteBusy(false);
    }
  }

  function switchStatus(next: ProjectListStatusFilter) {
    setStatusTab(next);
    setPage(1);
    setActionError(null);
    setNotice(null);
  }

  function renderCard(project: ProjectListItem) {
    const pub = project.publication ?? null;
    const isTrash = statusTab === "trash" || Boolean(project.deleted_at);
    const isLive = !isTrash && Boolean(pub?.published && pub?.site_url);
    const publishedHost =
      pub?.slug && pub.parent_host ? `${pub.slug}.${pub.parent_host}` : null;
    const publishedUrl = isLive ? pub?.site_url ?? null : null;
    const isSuite = Boolean(project.suite_module);
    const editHref = project.suite_module
      ? project.suite_module.studio_path
      : studioEditorPath(project.project_id);
    const editLabel = project.suite_module ? "Urus Modul" : "Sunting";
    const genId =
      project.latest_generation?.has_sitespec === true
        ? project.latest_generation.generation_id
        : null;
    const isBusy = busyId === project.project_id;
    const waShareUrl = publishedUrl
      ? `https://wa.me/?text=${encodeURIComponent(`Jemput lawati laman web kami ${project.display_name}: ${publishedUrl}`)}`
      : null;

    if (viewMode === "list") {
      return (
        <article
          key={project.project_id}
          className="flex flex-col gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-4 shadow-xs transition hover:border-[#0B7A5C]/40 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="hidden h-14 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E5E3DC] bg-[#F9F9F8] sm:block">
              <ProjectLiveThumbnail project={project} aspectClass="h-full w-full" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-bold text-[#111827]">{project.display_name}</h3>
                {isTrash ? (
                  <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                    Recycle Bin
                  </span>
                ) : isLive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                    <span className="size-1.5 rounded-full bg-[#16A34A]" />
                    Sedang Live
                  </span>
                ) : (
                  <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold text-[#475569]">
                    Unpublish
                  </span>
                )}
                <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                  {isSuite ? `Suite · ${project.suite_module?.label}` : "AI Builder"}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[11px] text-[#0F6B54]">
                {publishedHost ?? project.project_id}
              </p>
              <p className="text-[11px] text-[#6B7280]">
                {isTrash
                  ? `Dibuang: ${formatShortDate(project.deleted_at)}`
                  : `Dikemas kini: ${formatShortDate(project.updated_at ?? project.created_at)}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isTrash ? (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleRestore(project)}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-[#0F6B54] px-3 text-[11px] font-bold text-white hover:bg-[#095640] disabled:opacity-50"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Pulih Semula
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setDeleteTarget(project);
                    setDeleteConfirmText("");
                    setDeleteChecked(false);
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 size={12} aria-hidden="true" />
                  Padam Kekal
                </button>
              </>
            ) : (
              <>
                {publishedUrl ? (
                  <>
                    <a
                      href={publishedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#0F6B54] px-2.5 text-[11px] font-bold text-white hover:bg-[#095640]"
                    >
                      Lihat <ExternalLink size={11} aria-hidden="true" />
                    </a>
                    <CopyUrlButton url={publishedUrl} compact />
                  </>
                ) : null}
                <Link
                  to={editHref}
                  onClick={() => rememberStudioProject(project.project_id)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-[11px] font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                >
                  <PenLine size={11} aria-hidden="true" />
                  {editLabel}
                </Link>
                {isLive ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleUnpublish(project)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <EyeOff size={11} aria-hidden="true" />
                    Unpublish
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleRepublish(project)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#CBE7D9] bg-[#EDF7F2] px-2.5 text-[11px] font-bold text-[#0F6B54] hover:bg-[#DCF2E8] disabled:opacity-50"
                  >
                    <Upload size={11} aria-hidden="true" />
                    Terbit
                  </button>
                )}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleTrash(project)}
                  aria-label={`Buang ${project.display_name} ke Recycle Bin`}
                  className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 size={12} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </article>
      );
    }

    return (
      <article
        key={project.project_id}
        className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white shadow-xs transition duration-150 hover:border-[#0B7A5C]/45 hover:shadow-md"
      >
        {/* Thumbnail Header */}
        <div className="relative overflow-hidden border-b border-[#E5E3DC] bg-[#F3F4F6]">
          <ProjectLiveThumbnail project={project} aspectClass="aspect-[16/10]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#06152b]/80 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
              {isSuite ? (
                <>
                  <Store size={10} aria-hidden="true" />
                  {project.suite_module?.label}
                </>
              ) : (
                <>
                  <Sparkles size={10} aria-hidden="true" />
                  AI Builder
                </>
              )}
            </span>
            {isTrash ? (
              <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                Recycle Bin
              </span>
            ) : isLive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                <span className="size-1.5 rounded-full bg-white" />
                Sedang Live
              </span>
            ) : (
              <span className="rounded-full bg-[#475569] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                Unpublish
              </span>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-[#111827]">{project.display_name}</h3>
              {publishedUrl && publishedHost ? (
                <a
                  href={publishedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 block truncate font-mono text-[11px] font-semibold text-[#0F6B54] hover:underline"
                >
                  {publishedHost}
                </a>
              ) : (
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#6B7280]">
                  {publishedHost ? `${publishedHost} (tidak aktif)` : project.project_id}
                </p>
              )}
            </div>
            {!isTrash ? (
              <button
                type="button"
                title="Tukar nama laman"
                onClick={() => {
                  setRenameTarget(project);
                  setRenameDraft(project.display_name);
                }}
                className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg border border-transparent text-[#6B7280] transition hover:border-[#E5E7EB] hover:bg-[#F3F4F6] hover:text-[#111827]"
              >
                <Pencil size={12} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#6B7280]">
            <span>
              {project.selected_template_id
                ? `Templat: ${project.selected_template_id}`
                : "GOSME Project"}
            </span>
            <span>
              {isTrash
                ? `Dibuang ${formatShortDate(project.deleted_at)}`
                : formatShortDate(project.updated_at ?? project.created_at)}
            </span>
          </div>

          {/* Quick Actions Footer */}
          <div className="mt-auto pt-4">
            {isTrash ? (
              <div className="flex flex-wrap gap-2 border-t border-[#F1F5F9] pt-3">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleRestore(project)}
                  className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0F6B54] px-3 text-xs font-bold text-white transition hover:bg-[#095640] disabled:opacity-50"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Pulih Semula
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setDeleteTarget(project);
                    setDeleteConfirmText("");
                    setDeleteChecked(false);
                  }}
                  className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Padam Kekal
                </button>
              </div>
            ) : (
              <div className="space-y-2 border-t border-[#F1F5F9] pt-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {publishedUrl ? (
                    <a
                      href={publishedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#0F6B54] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#095640]"
                    >
                      Lihat Laman
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRepublish(project)}
                      className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#0F6B54] px-2.5 text-[11px] font-bold text-white transition hover:bg-[#095640] disabled:opacity-50"
                    >
                      <Upload size={11} aria-hidden="true" />
                      Terbit Semula
                    </button>
                  )}
                  <Link
                    to={editHref}
                    onClick={() => rememberStudioProject(project.project_id)}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-[11px] font-bold text-[#111827] transition hover:bg-[#F3F4F6]"
                  >
                    <PenLine size={11} aria-hidden="true" />
                    {editLabel}
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {publishedUrl ? <CopyUrlButton url={publishedUrl} compact /> : null}
                  {waShareUrl ? (
                    <a
                      href={waShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Kongsi ke WhatsApp"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-2 text-[11px] font-semibold text-[#166534] hover:bg-[#DCFCE7]"
                    >
                      <MessageCircle size={12} aria-hidden="true" />
                      WA
                    </a>
                  ) : null}
                  <Link
                    to="/studio/domain/subdomain"
                    title="Urus Domain"
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-2 text-[11px] font-semibold text-[#374151] hover:bg-[#F3F4F6]"
                  >
                    <Link2 size={12} aria-hidden="true" />
                    Domain
                  </Link>
                  {genId ? (
                    <Link
                      to={studioPreviewPathForGeneration(genId)}
                      onClick={() => rememberStudioProject(project.project_id)}
                      className="inline-flex h-8 items-center rounded-lg border border-[#D1D5DB] bg-white px-2 text-[11px] font-semibold text-[#374151] hover:bg-[#F3F4F6]"
                    >
                      Pratonton
                    </Link>
                  ) : null}
                  {isLive ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      title="Nyahaktifkan sementara"
                      onClick={() => void handleUnpublish(project)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                    >
                      <EyeOff size={11} aria-hidden="true" />
                      Unpublish
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={isBusy}
                    title="Buang ke Recycle Bin"
                    aria-label={`Buang ${project.display_name} ke Recycle Bin`}
                    onClick={() => void handleTrash(project)}
                    className="ml-auto inline-flex h-8 cursor-pointer items-center rounded-lg border border-rose-200 bg-rose-50 px-2 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 size={12} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <StudioShell title="Urus Website" hidePageTitle>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
              Urus Website
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Urus semua laman web AI Builder dan modul GOSME Suite anda — terbit, unpublish, kongsi,
              atau pulihkan daripada Recycle Bin.
            </p>
            <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {starterLimitReached ? (
              <Button href="/studio/langganan" variant="gosme">
                Naik Taraf Pelan
              </Button>
            ) : (
              <Button href="/wizard?new=1" variant="gosme">
                <Plus size={15} className="mr-1" aria-hidden="true" />
                Bina Website Baharu
              </Button>
            )}
          </div>
        </div>

        {starterLimitReached ? (
          <Alert tone="warning" title="Kuota Pelan Starter Penuh">
            Pelan Starter (Percuma) menyokong 1 laman web aktif. Untuk membina laman baharu, buang
            laman lama ke Recycle Bin atau{" "}
            <a href="/studio/langganan" className="font-semibold underline">
              naik taraf ke Pelan Grow
            </a>
            .
          </Alert>
        ) : null}

        {actionError ? <Alert tone="danger">{actionError}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {showApiList && hasInProgress ? (
          <Alert tone="info">Status penjanaan dikemas kini secara automatik.</Alert>
        ) : null}

        {showApiList ? (
          <>
            {/* Hybrid 1: Spotlight Featured Live Card */}
            {featuredLive && featuredLive.publication?.site_url ? (
              <section
                aria-label="Laman Utama Sedang Live"
                className="overflow-hidden rounded-2xl border border-[#D4ECDF] bg-white shadow-xs"
              >
                <div className="grid gap-0 lg:grid-cols-12">
                  <div className="relative bg-[#F3F4F6] lg:col-span-5">
                    <ProjectLiveThumbnail project={featuredLive} aspectClass="aspect-[16/9] lg:h-full" />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-[#16A34A] px-3 py-1 text-[11px] font-bold text-white shadow-sm">
                      <span className="size-1.5 rounded-full bg-white" />
                      Utama · Sedang Live
                    </span>
                  </div>
                  <div className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
                    <div>
                      <p className="text-[11px] font-bold tracking-[0.08em] text-[#0B7A5C] uppercase">
                        Sorotan Laman Aktif
                      </p>
                      <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[#111827]">
                        {featuredLive.display_name}
                      </h2>
                      <a
                        href={featuredLive.publication.site_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-block break-all font-mono text-xs font-semibold text-[#0F6B54] hover:underline"
                      >
                        {featuredLive.publication.slug}.{featuredLive.publication.parent_host}
                      </a>
                      <p className="mt-2 text-xs leading-5 text-[#6B7280]">
                        Terakhir dikemas kini:{" "}
                        {formatShortDate(featuredLive.updated_at ?? featuredLive.created_at)}
                        {featuredLive.selected_template_id
                          ? ` · Templat ${featuredLive.selected_template_id}`
                          : ""}
                      </p>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <a
                        href={featuredLive.publication.site_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F6B54] px-5 text-xs font-bold text-white transition hover:bg-[#095640]"
                      >
                        Lihat Laman Web
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                      <Link
                        to={
                          featuredLive.suite_module
                            ? featuredLive.suite_module.studio_path
                            : studioEditorPath(featuredLive.project_id)
                        }
                        onClick={() => rememberStudioProject(featuredLive.project_id)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs font-bold text-[#111827] hover:bg-[#F3F4F6]"
                      >
                        <PenLine size={13} aria-hidden="true" />
                        {featuredLive.suite_module ? "Urus Modul Suite" : "Buka Editor"}
                      </Link>
                      <CopyUrlButton url={featuredLive.publication.site_url} />
                      <Link
                        to="/studio/domain/subdomain"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#374151] hover:bg-[#F3F4F6]"
                      >
                        <Link2 size={13} aria-hidden="true" />
                        Urus Domain
                      </Link>
                    </div>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Cloned Filter Bar: Status Tabs + Type Filter + Search + Grid/List Toggle */}
            <section
              aria-label="Tapisan dan carian website"
              className="space-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-3.5 shadow-xs sm:p-4"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div role="tablist" aria-label="Status website" className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "all", label: "Semua", count: counts.all, dot: "" },
                      { key: "live", label: "Sedang Live", count: counts.live, dot: "bg-[#16A34A]" },
                      { key: "unpublished", label: "Unpublish", count: counts.unpublished, dot: "bg-[#64748B]" },
                      { key: "trash", label: "Recycle Bin", count: counts.trash, dot: "bg-rose-500" },
                    ] as const
                  ).map((tab) => {
                    const active = statusTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => switchStatus(tab.key)}
                        className={cx(
                          "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition",
                          active
                            ? tab.key === "trash"
                              ? "bg-rose-600 text-white shadow-xs"
                              : "bg-[#0F6B54] text-white shadow-xs"
                            : "border border-[#E5E7EB] bg-[#F9FAFB] text-[#374151] hover:bg-[#F3F4F6]",
                        )}
                      >
                        {tab.dot ? (
                          <span
                            className={cx(
                              "size-1.5 rounded-full",
                              active ? "bg-white" : tab.dot,
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                        <span>{tab.label}</span>
                        <span
                          className={cx(
                            "rounded-full px-1.5 py-0.5 text-[10px]",
                            active ? "bg-white/20 text-white" : "bg-[#E5E7EB] text-[#4B5563]",
                          )}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative min-w-0 flex-1 sm:w-56 sm:flex-none">
                    <Search
                      size={14}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9CA3AF]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Cari website atau subdomain..."
                      className="h-9 w-full rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0B7A5C] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="inline-flex rounded-xl border border-[#D1D5DB] bg-[#F9FAFB] p-0.5">
                    <button
                      type="button"
                      aria-label="Paparan Grid"
                      aria-pressed={viewMode === "grid"}
                      onClick={() => setViewMode("grid")}
                      className={cx(
                        "grid size-8 cursor-pointer place-items-center rounded-lg transition",
                        viewMode === "grid"
                          ? "bg-white text-[#0F6B54] shadow-xs"
                          : "text-[#6B7280] hover:text-[#111827]",
                      )}
                    >
                      <LayoutGrid size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Paparan Senarai"
                      aria-pressed={viewMode === "list"}
                      onClick={() => setViewMode("list")}
                      className={cx(
                        "grid size-8 cursor-pointer place-items-center rounded-lg transition",
                        viewMode === "list"
                          ? "bg-white text-[#0F6B54] shadow-xs"
                          : "text-[#6B7280] hover:text-[#111827]",
                      )}
                    >
                      <List size={15} aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    aria-label="Muat semula senarai"
                    onClick={() => void refresh()}
                    className="grid size-9 cursor-pointer place-items-center rounded-xl border border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-2.5 text-[11px]">
                <span className="mr-1 font-semibold text-[#6B7280]">Jenis:</span>
                {(
                  [
                    { key: "all", label: "Semua Jenis" },
                    { key: "builder", label: "AI Builder" },
                    { key: "suite", label: "GOSME Suite" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setTypeFilter(opt.key);
                      setPage(1);
                    }}
                    className={cx(
                      "cursor-pointer rounded-full px-2.5 py-1 font-semibold transition",
                      typeFilter === opt.key
                        ? "bg-[#111827] text-white"
                        : "bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Recycle Bin Notice Banner */}
            {statusTab === "trash" ? (
              <Alert tone="warning" title="Recycle Bin — Pemulihan & Padam Kekal">
                Laman di dalam Recycle Bin telah dinyahaktifkan dari awam. Klik{" "}
                <strong>Pulih Semula</strong> untuk kembalikan ke tab Unpublish, atau{" "}
                <strong>Padam Kekal</strong> jika pasti tidak diperlukan lagi.
              </Alert>
            ) : null}

            {/* State Views */}
            {state.kind === "loading" ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-64 animate-pulse rounded-2xl bg-[#E5E3DC]/70" />
                ))}
              </div>
            ) : state.kind === "error" ? (
              <Alert tone="danger">{state.message}</Alert>
            ) : projects.length > 0 ? (
              <>
                <div
                  className={
                    viewMode === "grid"
                      ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                      : "flex flex-col gap-3"
                  }
                >
                  {projects.map(renderCard)}
                </div>

                <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="vw-tabular-nums text-xs text-muted">
                    {meta
                      ? `Halaman ${meta.current_page} / ${meta.last_page} · ${meta.total} website (${perPage} setiap halaman)`
                      : null}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="gosmeSecondary"
                      size="sm"
                      disabled={!showPagination || page <= 1}
                      onClick={() => setPage((c) => Math.max(1, c - 1))}
                    >
                      Sebelumnya
                    </Button>
                    <Button
                      variant="gosmeSecondary"
                      size="sm"
                      disabled={!showPagination || (meta !== null && page >= meta.last_page)}
                      onClick={() => setPage((c) => c + 1)}
                    >
                      Seterusnya
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <Card variant="outlined" className="border-dashed border-gosme/40 bg-white py-10 text-center">
                <Globe size={28} className="mx-auto text-[#9CA3AF]" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-[#111827]">
                  {statusTab === "trash"
                    ? "Recycle Bin kosong"
                    : statusTab === "live"
                      ? "Tiada laman sedang live buat masa ini"
                      : statusTab === "unpublished"
                        ? "Tiada laman dalam status Unpublish"
                        : "Tiada laman web dijumpai"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {statusTab === "all" && !searchQuery
                    ? "Gunakan wizard untuk mencipta laman web pertama anda di GOSME."
                    : "Cuba tukar tab status atau kosongkan carian."}
                </p>
                {statusTab === "all" && !searchQuery ? (
                  <div className="mt-4">
                    <Button href="/wizard?new=1" variant="gosme" size="sm">
                      Mulakan wizard
                    </Button>
                  </div>
                ) : null}
              </Card>
            )}
          </>
        ) : (
          <Card as="article">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-vivid-navy">{demoUser.business}</h2>
                <p className="font-mono text-xs text-muted">{demoUser.host}</p>
              </div>
              <span className="rounded-full bg-[#EDF7F2] px-2.5 py-0.5 text-xs font-bold text-[#0F6B54]">
                Draf demo
              </span>
            </div>
            <img
              src="/templates/food-restaurant-desktop.svg"
              alt=""
              className="mt-4 aspect-[16/7] w-full rounded-2xl border border-line object-cover object-top"
            />
            <p role="status" className="mt-4 text-sm text-muted">
              {demoNote}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button variant="gosmeSecondary" onClick={() => setDemoNote("Pautan contoh disalin.")}>
                Salin URL contoh
              </Button>
              <Button href="/studio/editor" variant="gosme">
                Buka editor
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Rename Modal */}
      <Modal
        open={Boolean(renameTarget)}
        size="sm"
        title="Tukar Nama Laman Web"
        description="Nama ini digunakan untuk memudahkan anda mengenal pasti laman di dalam GOSME Studio."
        onClose={() => !renameBusy && setRenameTarget(null)}
      >
        <form onSubmit={(e) => void submitRename(e)} className="space-y-4">
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={renameDraft}
            onChange={(e) => setRenameDraft(e.target.value)}
            placeholder="Contoh: Pasar Segar Khairul"
            className="h-10 w-full rounded-xl border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] focus:border-[#0B7A5C] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="gosmeGhost"
              disabled={renameBusy}
              onClick={() => setRenameTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" variant="gosme" loading={renameBusy} disabled={renameDraft.trim().length < 2}>
              Simpan Nama
            </Button>
          </div>
        </form>
      </Modal>

      {/* Permanent Delete Confirmation Modal (Recycle Bin) */}
      <Modal
        open={Boolean(deleteTarget)}
        size="md"
        title="Padam Kekal Laman Web?"
        description="Tindakan ini tidak boleh diundurkan. Semua penerbitan dan sambungan domain bagi laman ini akan dibuang secara kekal."
        onClose={() => !deleteBusy && setDeleteTarget(null)}
      >
        {deleteTarget ? (
          <div className="space-y-4 text-xs text-[#374151]">
            <Alert tone="danger">
              Sila taip <strong>{deleteTarget.display_name}</strong> untuk mengesahkan pemadaman kekal.
            </Alert>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={deleteTarget.display_name}
              className="h-10 w-full rounded-xl border border-rose-300 bg-white px-3 text-sm text-[#111827] focus:border-rose-500 focus:outline-none"
            />
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={deleteChecked}
                onChange={(e) => setDeleteChecked(e.target.checked)}
                className="mt-0.5 size-4 accent-rose-600"
              />
              <span>
                Saya faham laman <strong>{deleteTarget.display_name}</strong> akan dipadam kekal dan
                tidak boleh dipulihkan semula.
              </span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="gosmeGhost"
                disabled={deleteBusy}
                onClick={() => setDeleteTarget(null)}
              >
                Batal
              </Button>
              <button
                type="button"
                disabled={
                  deleteBusy ||
                  !deleteChecked ||
                  deleteConfirmText.trim() !== deleteTarget.display_name
                }
                onClick={() => void submitForceDelete()}
                className="inline-flex h-10 cursor-pointer items-center justify-center rounded-xl bg-rose-600 px-4 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleteBusy ? "Memadam…" : "Ya, Padam Kekal"}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </StudioShell>
  );
}
