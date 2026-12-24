import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  ExternalLink,
  Globe,
  Headphones,
  Layers,
  LayoutGrid,
  Mail,
  MessageCircle,
  Monitor,
  PenLine,
  PlayCircle,
  RefreshCw,
  Rocket,
  Settings,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { useTenantProfile } from "../../hooks/useTenantProfile.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import {
  isGenerationInProgress,
  listProjectReleases,
  type ProjectListItem,
  type ProjectReleasesList,
} from "../../lib/projectApi.ts";
import { getActiveProjectId } from "../../lib/projectSession.ts";
import {
  rememberStudioProject,
  studioEditorPath,
  studioPreviewPathForGeneration,
} from "../../lib/studioProjectRoutes.ts";
import { StudioShell } from "./Shell.tsx";

const OFFICIAL_TEMPLATES = new Set([
  "minimal-clean",
  "premium-luxury",
  "modern-commerce",
  "corporate-pro",
  "food-restaurant",
  "creative-tech",
  "klinik-kesihatan",
  "salon-kecantikan",
  "bengkel-automotif",
  "hartanah-ejen",
  "homestay-penginapan",
  "tuisyen-pendidikan",
  "katering-kenduri",
  "fesyen-muslimah",
  "gim-kecergasan",
  "servis-aircond",
  "guaman-akaun",
  "pelancongan-umrah",
  "kedai-bunga",
  "fotografi-kreatif",
]);

function previewImageFor(templateId: string | null | undefined): string {
  if (templateId && OFFICIAL_TEMPLATES.has(templateId)) {
    return `/templates/${templateId}-desktop.svg`;
  }
  return "/templates/minimal-clean-desktop.svg";
}

function formatMalayDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("ms-MY", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatMalayTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("ms-MY", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

type WebsiteStatusBadge = {
  label: string;
  tone: "published" | "draft" | "generating" | "failed";
};

function resolveWebsiteStatus(
  project: ProjectListItem,
  releases: ProjectReleasesList | null,
): WebsiteStatusBadge {
  if (releases?.active_release_id) {
    return { label: "Diterbitkan", tone: "published" };
  }
  const gen = project.latest_generation;
  if (gen && isGenerationInProgress(gen.status)) {
    return { label: "Sedang dijana", tone: "generating" };
  }
  if (gen?.status === "failed") {
    return { label: "Penjanaan gagal", tone: "failed" };
  }
  return { label: "Draf", tone: "draft" };
}

function badgeClasses(tone: WebsiteStatusBadge["tone"]): string {
  switch (tone) {
    case "published":
      return "bg-[#0B7A5C] text-white";
    case "generating":
      return "bg-amber-100 text-amber-800 border border-amber-200";
    case "failed":
      return "bg-red-100 text-red-800 border border-red-200";
    default:
      return "bg-[#F3F2EC] text-[#374151] border border-[#E5E3DC]";
  }
}

const ONBOARDING_STEPS = [
  { num: 1, label: "Maklumat perniagaan" },
  { num: 2, label: "Reka bentuk" },
  { num: 3, label: "Jana laman" },
  { num: 4, label: "Edit" },
  { num: 5, label: "Terbitkan" },
] as const;

function DashboardLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuatkan papan pemuka">
      <div>
        <div className="h-8 w-72 animate-pulse rounded-xl bg-[#E5E3DC]" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-lg bg-[#E5E3DC]" />
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="h-64 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="h-32 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
            <div className="h-32 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
            <div className="h-32 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
          </div>
        </div>
        <div className="space-y-5 lg:col-span-4">
          <div className="h-56 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
          <div className="h-44 animate-pulse rounded-2xl border border-[#E5E3DC] bg-white" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const session = getAuthSession();
  const { state: projectsState, refresh: refreshProjects, apiConfigured } = useBackendProjectList();
  const {
    state: tenantState,
    refresh: refreshTenant,
    publishSlug,
  } = useTenantProfile(Boolean(session));

  const projects = useMemo(
    () => (projectsState.kind === "ready" ? projectsState.result.data : []),
    [projectsState],
  );

  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => getActiveProjectId());
  const [releasesMap, setReleasesMap] = useState<Record<string, ProjectReleasesList | null>>({});

  // Keep selectedProjectId valid & synchronized with session storage
  const selectedProject = useMemo(() => {
    if (projects.length === 0) return null;
    if (selectedProjectId) {
      const found = projects.find((p) => p.project_id === selectedProjectId);
      if (found) return found;
    }
    return projects[0] ?? null;
  }, [projects, selectedProjectId]);

  useEffect(() => {
    if (selectedProject) {
      rememberStudioProject(selectedProject.project_id);
    }
  }, [selectedProject]);

  // Fetch publication/release status for the selected project
  useEffect(() => {
    if (!selectedProject || !apiConfigured || !session?.token) return;
    const projectId = selectedProject.project_id;
    let cancelled = false;
    void listProjectReleases(projectId)
      .then((res) => {
        if (!cancelled) {
          setReleasesMap((prev) => ({ ...prev, [projectId]: res }));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReleasesMap((prev) => ({ ...prev, [projectId]: null }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProject, apiConfigured, session?.token]);

  const planCode =
    tenantState.kind === "ready" && "plan_code" in tenantState.profile
      ? String(tenantState.profile.plan_code ?? "starter").toLowerCase()
      : "starter";

  const isGrow = planCode === "grow";
  const isPro = planCode === "pro";

  const planName = isPro ? "Pro" : isGrow ? "Grow" : "Starter";
  const planBadge = isPro || isGrow ? "Aktif" : "Percuma";
  const planDescription = isPro
    ? "Sesuai untuk agensi & perniagaan berkembang dengan keperluan berbilang laman."
    : isGrow
      ? "Sesuai untuk perniagaan aktif dengan domain tersuai dan kuota tambahan."
      : "Sesuai untuk permulaan perniagaan anda di alam digital.";

  const maxWebsites = isPro ? 15 : isGrow ? 5 : 1;
  const usedWebsites = projects.length;
  const quotaPct = Math.min(100, Math.round((usedWebsites / maxWebsites) * 100));

  const isPlanLoading =
    apiConfigured && Boolean(session?.token) && tenantState.kind === "loading";
  const isPlanError = tenantState.kind === "error";

  const isLoading =
    apiConfigured &&
    Boolean(session?.token) &&
    (projectsState.kind === "loading" || projectsState.kind === "idle");

  const isError = projectsState.kind === "error";

  const selectedReleases = selectedProject ? (releasesMap[selectedProject.project_id] ?? null) : null;
  const activeRelease = useMemo(() => {
    if (!selectedReleases?.active_release_id) return null;
    return (
      selectedReleases.releases.find((r) => r.release_id === selectedReleases.active_release_id) ??
      selectedReleases.releases.find((r) => r.is_active) ??
      null
    );
  }, [selectedReleases]);

  const publishParentHost =
    tenantState.kind === "ready" && tenantState.profile.publish_parent_host
      ? tenantState.profile.publish_parent_host
      : "gosme.my";

  const tenantSiteUrl =
    tenantState.kind === "ready" && tenantState.profile.default_site_url
      ? tenantState.profile.default_site_url
      : publishSlug
        ? `https://${publishSlug}.${publishParentHost}`
        : null;

  const tenantHostLabel = publishSlug ? `${publishSlug}.${publishParentHost}` : null;

  const websiteStatus = selectedProject
    ? resolveWebsiteStatus(selectedProject, selectedReleases)
    : null;

  const projectDisplayName =
    selectedProject?.display_name?.trim() || "Laman Web Tanpa Nama";

  const hasEditableSitespec = selectedProject?.latest_generation?.has_sitespec === true;

  const editorBlockedReason = useMemo(() => {
    if (!selectedProject || !websiteStatus) return null;
    if (websiteStatus.tone === "generating") {
      return "Laman web anda sedang dijana. Editor Website akan tersedia sebaik sahaja penjanaan selesai.";
    }
    if (websiteStatus.tone === "failed" && !hasEditableSitespec) {
      return "Penjanaan laman web gagal. Sila bina semula melalui Wizard atau hubungi sokongan.";
    }
    if (websiteStatus.tone === "draft" && !hasEditableSitespec) {
      return "Laman web ini belum mempunyai reka bentuk untuk diedit. Sila lengkapkan Wizard terlebih dahulu.";
    }
    return null;
  }, [selectedProject, websiteStatus, hasEditableSitespec]);

  const editorHref = selectedProject
    ? studioEditorPath(selectedProject.project_id)
    : "/wizard?new=1";

  const lastUpdatedIso = activeRelease?.created_at ?? selectedProject?.created_at ?? null;
  const lastUpdatedDateLabel = formatMalayDate(lastUpdatedIso);

  const previewHref =
    hasEditableSitespec && selectedProject?.latest_generation?.generation_id
      ? studioPreviewPathForGeneration(selectedProject.latest_generation.generation_id)
      : null;

  const analyticsEmptyCaption =
    websiteStatus?.tone === "published"
      ? "Belum ada data direkodkan"
      : "Statistik akan direkodkan selepas laman diterbitkan";

  // Build real recent activity items (no fabricated timestamps or data)
  const recentActivities = useMemo(() => {
    if (!selectedProject) return [];
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      dateLabel: string | null;
      timeLabel: string | null;
      icon: typeof Rocket;
    }> = [];

    if (activeRelease) {
      items.push({
        id: `release-${activeRelease.release_id}`,
        title: "Laman web diterbitkan",
        detail: tenantHostLabel ?? selectedProject.display_name,
        dateLabel: formatMalayDate(activeRelease.created_at),
        timeLabel: formatMalayTime(activeRelease.created_at),
        icon: Rocket,
      });
    }

    if (selectedProject.latest_generation?.has_sitespec) {
      items.push({
        id: `gen-${selectedProject.latest_generation.generation_id}`,
        title: "Reka bentuk laman dijana",
        detail: selectedProject.selected_template_id
          ? `Templat: ${selectedProject.selected_template_id}`
          : selectedProject.display_name,
        dateLabel: formatMalayDate(selectedProject.created_at),
        timeLabel: formatMalayTime(selectedProject.created_at),
        icon: Sparkles,
      });
    }

    items.push({
      id: `proj-${selectedProject.project_id}`,
      title: "Projek laman web dicipta",
      detail: selectedProject.display_name,
      dateLabel: formatMalayDate(selectedProject.created_at),
      timeLabel: formatMalayTime(selectedProject.created_at),
      icon: Globe,
    });

    return items;
  }, [selectedProject, activeRelease, tenantHostLabel]);

  return (
    <StudioShell
      title="Papan Pemuka"
      hidePageTitle
      hasProjects={projects.length > 0}
      activeProjectId={selectedProject?.project_id ?? null}
      editorBlockedReason={editorBlockedReason}
    >
      {isLoading ? (
        <DashboardLoadingSkeleton />
      ) : isError ? (
        <section className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertCircle size={22} aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-[#111827]">
            Gagal memuatkan Papan Pemuka
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-[#6B7280]">
            Kami tidak dapat memuatkan maklumat laman web anda buat masa ini. Sila cuba semula sebentar lagi.
          </p>
          <button
            type="button"
            onClick={() => void refreshProjects()}
            className="mt-5 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7A5C] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Cuba Semula
          </button>
        </section>
      ) : !selectedProject ? (
        /* =====================================================================
           STATE A: PENGGUNA BELUM MEMPUNYAI WEBSITE (ONBOARDING VIEW)
        ===================================================================== */
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
              Selamat datang ke GOSME Studio
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Urus laman web, pantau prestasi dan kembangkan perniagaan anda.
            </p>
            <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left / Main 8 columns */}
            <div className="space-y-5 lg:col-span-8">
              {/* Hero Onboarding Card */}
              <section
                aria-labelledby="onboarding-hero-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="shrink-0 sm:w-52">
                    <img
                      src="/studio/dashboard-empty-hero.svg"
                      alt="Ilustrasi pembinaan laman web pertama GOSME"
                      className="mx-auto w-44 rounded-xl sm:w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      id="onboarding-hero-title"
                      className="text-xl font-bold tracking-tight text-[#111827]"
                    >
                      Laman web pertama anda belum dibina
                    </h2>
                    <p className="mt-1.5 text-sm leading-6 text-[#6B7280]">
                      Cipta laman web profesional untuk perniagaan anda dalam beberapa langkah mudah dan berpandu.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <Link
                        to="/wizard?new=1"
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                      >
                        <Sparkles size={14} aria-hidden="true" />
                        Mulakan Wizard
                      </Link>
                      <Link
                        to="/templates"
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                      >
                        <PlayCircle size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                        Lihat contoh laman
                      </Link>
                    </div>
                  </div>
                </div>

                {/* 5-step process strip */}
                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[#E5E3DC] pt-4 text-xs text-[#4B5563]">
                  {ONBOARDING_STEPS.map((step, index) => (
                    <div key={step.num} className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="grid size-5 place-items-center rounded-full border border-[#CBE7D9] bg-[#EDF7F2] text-[11px] font-semibold text-[#0B7A5C]">
                          {step.num}
                        </span>
                        <span className="font-medium text-[#374151]">{step.label}</span>
                      </span>
                      {index < ONBOARDING_STEPS.length - 1 ? (
                        <ArrowRight size={13} className="text-[#9CA3AF]" aria-hidden="true" />
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>

              {/* Quota & Honest Empty Metric Cards */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <Monitor size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">Laman web aktif</p>
                      <p className="vw-tabular-nums text-2xl font-bold text-[#111827]">
                        0/{maxWebsites}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                    Anda boleh membina sehingga {maxWebsites} laman web (mengikut pelan semasa).
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <Users size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">Pelawat bulan ini</p>
                      <p className="vw-tabular-nums text-2xl font-bold text-[#111827]">—</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                    Bilangan pelawat ke laman web anda pada bulan semasa.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <MessageCircle size={18} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#6B7280]">Klik WhatsApp</p>
                      <p className="vw-tabular-nums text-2xl font-bold text-[#111827]">—</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                    Jumlah klik butang WhatsApp daripada laman web anda.
                  </p>
                </div>
              </div>

              {/* Perkara yang boleh dilakukan */}
              <section aria-labelledby="boleh-dilakukan-title">
                <div className="flex items-center gap-2">
                  <Layers size={16} className="text-[#0B7A5C]" aria-hidden="true" />
                  <h2 id="boleh-dilakukan-title" className="text-base font-bold text-[#111827]">
                    Perkara yang boleh dilakukan
                  </h2>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-3">
                  <Link
                    to="/wizard?new=1"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div>
                      <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <Monitor size={17} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[#111827]">Bina laman web</h3>
                      <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                        Mulakan wizard berpandu untuk mencipta laman web perniagaan anda.
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>

                  <Link
                    to="/templates"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div>
                      <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <LayoutGrid size={17} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[#111827]">
                        Pilih templat industri
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                        Terokai koleksi templat yang disuaikan mengikut jenis perniagaan anda.
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>

                  <Link
                    to="/studio/tetapan"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div>
                      <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <UserCheck size={17} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[#111827]">
                        Sediakan profil perniagaan
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                        Lengkapkan maklumat perniagaan, logo, hubungan dan perkhidmatan anda.
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              </section>

              {/* Panduan ringkas */}
              <section aria-labelledby="panduan-ringkas-title">
                <div className="flex items-center gap-2">
                  <BookOpen size={16} className="text-[#0B7A5C]" aria-hidden="true" />
                  <h2 id="panduan-ringkas-title" className="text-base font-bold text-[#111827]">
                    Panduan ringkas
                  </h2>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Link
                    to="/studio/laman"
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <Rocket size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">
                          Cara menerbitkan laman web
                        </h3>
                        <p className="mt-0.5 text-xs leading-5 text-[#6B7280]">
                          Ketahui langkah mudah untuk menerbitkan laman web anda supaya boleh diakses pelanggan.
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B7A5C]"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    to="/studio/whatsapp"
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <MessageCircle size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">
                          Cara menghubungkan WhatsApp
                        </h3>
                        <p className="mt-0.5 text-xs leading-5 text-[#6B7280]">
                          Pelajari cara menambah butang WhatsApp untuk menerima pertanyaan dan tempahan.
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B7A5C]"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </section>
            </div>

            {/* Right 4 columns */}
            <aside className="space-y-5 lg:col-span-4">
              {/* Current Plan Card */}
              <section
                aria-labelledby="pelan-semasa-empty-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5"
              >
                {isPlanLoading ? (
                  <div className="space-y-3" aria-busy="true">
                    <div className="h-5 w-28 animate-pulse rounded bg-[#E5E3DC]" />
                    <div className="h-7 w-24 animate-pulse rounded bg-[#E5E3DC]" />
                    <div className="h-16 animate-pulse rounded-xl bg-[#F3F2EC]" />
                  </div>
                ) : isPlanError ? (
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500">
                        <Crown size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#6B7280]">Pelan semasa</p>
                        <h2 id="pelan-semasa-empty-title" className="text-sm font-bold text-[#111827]">
                          Tidak tersedia
                        </h2>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                      Maklumat pelan tidak tersedia buat masa ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshTenant()}
                      className="mt-4 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      Muat Semula
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-500">
                          <Crown size={20} aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Pelan semasa</p>
                          <h2
                            id="pelan-semasa-empty-title"
                            className="text-xl font-bold text-[#111827]"
                          >
                            {planName}
                          </h2>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#EDF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#0B7A5C]">
                        {planBadge}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[#6B7280]">{planDescription}</p>

                    <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                        <Monitor size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                        <span>Kuota laman web</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-[#111827]">
                        0 laman web daripada {maxWebsites}
                      </p>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E3DC]">
                        <div className="h-full w-0 rounded-full bg-[#0B7A5C] transition-all duration-300" />
                      </div>
                    </div>

                    <Link
                      to="/studio/langganan"
                      className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                    >
                      Lihat pilihan pelan
                    </Link>
                  </>
                )}
              </section>

              {/* Help Card */}
              <section
                aria-labelledby="bantuan-empty-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                    <Headphones size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="bantuan-empty-title" className="text-base font-bold text-[#111827]">
                      Perlukan bantuan?
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                      Ada soalan, masalah teknikal atau perlukan panduan? Pasukan sokongan kami sedia membantu anda.
                    </p>
                  </div>
                </div>
                <Link
                  to="/studio/tiket"
                  className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                >
                  <Mail size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                  Hantar tiket sokongan
                </Link>
              </section>
            </aside>
          </div>
        </div>
      ) : (
        /* =====================================================================
           STATE B: PENGGUNA SUDAH MEMPUNYAI WEBSITE (MANAGEMENT VIEW)
        ===================================================================== */
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111827] sm:text-[1.75rem]">
                Selamat kembali!
              </h1>
              <p className="mt-1 text-sm text-[#6B7280]">
                Urus laman web dan pantau prestasi perniagaan anda.
              </p>
              <div className="mt-3 h-1 w-10 rounded-full bg-[#0B7A5C]" />
            </div>

            {projects.length > 1 ? (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="pilih-projek-dashboard"
                  className="text-xs font-medium text-[#6B7280]"
                >
                  Laman aktif:
                </label>
                <select
                  id="pilih-projek-dashboard"
                  value={selectedProject.project_id}
                  onChange={(event) => {
                    const nextId = event.target.value;
                    setSelectedProjectId(nextId);
                    rememberStudioProject(nextId);
                  }}
                  className="h-9 rounded-xl border border-[#E5E3DC] bg-white px-3 text-xs font-semibold text-[#111827] focus:border-[#0B7A5C] focus:outline-none"
                >
                  {projects.map((proj) => (
                    <option key={proj.project_id} value={proj.project_id}>
                      {proj.display_name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>

          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left / Main 8 columns */}
            <div className="space-y-5 lg:col-span-8">
              {/* Website Summary Card */}
              <section
                aria-labelledby="ringkasan-laman-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6"
              >
                <div className="grid gap-5 md:grid-cols-12 md:items-center">
                  {/* Website Preview Thumbnail */}
                  <div className="md:col-span-6">
                    <div className="overflow-hidden rounded-xl border border-[#E5E3DC] bg-[#F9F8F5]">
                      <img
                        src={previewImageFor(selectedProject.selected_template_id)}
                        alt={`Pratonton laman ${selectedProject.display_name}`}
                        className="aspect-[16/10] w-full object-cover object-top"
                      />
                    </div>
                  </div>

                  {/* Website Details & Actions */}
                  <div className="flex min-w-0 flex-col justify-between md:col-span-6">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold tracking-[0.04em] text-[#6B7280] uppercase">
                          Laman Web Aktif
                        </span>
                        {websiteStatus ? (
                          <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badgeClasses(
                              websiteStatus.tone,
                            )}`}
                          >
                            {websiteStatus.tone === "published" ? (
                              <CheckCircle2 size={12} aria-hidden="true" />
                            ) : websiteStatus.tone === "generating" ? (
                              <span
                                className="size-1.5 animate-pulse rounded-full bg-amber-600"
                                aria-hidden="true"
                              />
                            ) : websiteStatus.tone === "failed" ? (
                              <AlertCircle size={12} aria-hidden="true" />
                            ) : (
                              <span
                                className="size-1.5 rounded-full bg-[#6B7280]"
                                aria-hidden="true"
                              />
                            )}
                            {websiteStatus.label}
                          </span>
                        ) : null}
                      </div>

                      <h2
                        id="ringkasan-laman-title"
                        title={projectDisplayName}
                        className="mt-2 line-clamp-2 break-words text-xl font-bold leading-snug tracking-tight text-[#111827]"
                      >
                        {projectDisplayName}
                      </h2>

                      {tenantHostLabel && websiteStatus?.tone === "published" && tenantSiteUrl ? (
                        <a
                          href={tenantSiteUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={tenantSiteUrl}
                          className="mt-1.5 inline-flex max-w-full items-start gap-1.5 text-xs font-medium text-[#0B7A5C] hover:underline"
                        >
                          <Globe size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                          <span className="break-all">{tenantHostLabel}</span>
                          <ExternalLink size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
                        </a>
                      ) : tenantHostLabel ? (
                        <p
                          title={tenantHostLabel}
                          className="mt-1.5 inline-flex max-w-full items-start gap-1.5 text-xs font-medium text-[#6B7280]"
                        >
                          <Globe size={13} className="mt-0.5 shrink-0 text-[#0B7A5C]" aria-hidden="true" />
                          <span className="break-all">{tenantHostLabel}</span>
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-[#6B7280]">
                          Subdomain belum diterbitkan
                        </p>
                      )}
                    </div>

                    <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                      {websiteStatus?.tone === "published"
                        ? "Laman web anda aktif dan boleh diakses oleh pelanggan."
                        : websiteStatus?.tone === "generating"
                          ? "Reka bentuk laman web anda sedang dijana secara automatik. Halaman ini akan dikemas kini sebaik sahaja ia siap."
                          : websiteStatus?.tone === "failed"
                            ? "Penjanaan laman web ini tidak dapat diselesaikan buat sementara waktu. Anda boleh cuba bina semula melalui Wizard atau hubungi pasukan sokongan kami untuk bantuan."
                            : "Laman web ini masih dalam draf dan belum diterbitkan kepada pelanggan."}
                    </p>

                    {websiteStatus?.tone === "generating" ? (
                      <div className="mt-3" aria-label="Proses penjanaan sedang berjalan">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-100">
                          <div className="h-full w-2/3 animate-pulse rounded-full bg-amber-500" />
                        </div>
                        <p className="mt-1.5 text-[11px] text-amber-800">
                          Proses sedang berjalan…
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-4 flex flex-col gap-2">
                      {websiteStatus?.tone === "published" && tenantSiteUrl ? (
                        <>
                          <a
                            href={tenantSiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                            Lihat Laman Web
                          </a>
                          <Link
                            to={editorHref}
                            onClick={() => rememberStudioProject(selectedProject.project_id)}
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <PenLine size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                            Edit Website
                          </Link>
                          <Link
                            to="/studio/laman"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <Settings size={14} className="text-[#6B7280]" aria-hidden="true" />
                            Urus Penerbitan
                          </Link>
                        </>
                      ) : websiteStatus?.tone === "generating" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void refreshProjects()}
                            className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                          >
                            <RefreshCw size={14} aria-hidden="true" />
                            Semak Status
                          </button>
                          <Link
                            to="/studio/laman"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <Globe size={14} className="text-[#6B7280]" aria-hidden="true" />
                            Lihat Laman Web Saya
                          </Link>
                        </>
                      ) : websiteStatus?.tone === "failed" ? (
                        <>
                          {hasEditableSitespec ? (
                            <Link
                              to={editorHref}
                              onClick={() => rememberStudioProject(selectedProject.project_id)}
                              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                            >
                              <PenLine size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                              Edit Website
                            </Link>
                          ) : null}
                          <Link
                            to="/wizard?new=1"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                          >
                            <Sparkles size={14} aria-hidden="true" />
                            Bina Semula (Wizard)
                          </Link>
                          <Link
                            to="/studio/tiket"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <Mail size={14} className="text-[#6B7280]" aria-hidden="true" />
                            Hubungi Sokongan
                          </Link>
                        </>
                      ) : hasEditableSitespec ? (
                        <>
                          <Link
                            to={editorHref}
                            onClick={() => rememberStudioProject(selectedProject.project_id)}
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                          >
                            <PenLine size={14} aria-hidden="true" />
                            Edit Website
                          </Link>
                          {previewHref ? (
                            <Link
                              to={previewHref}
                              onClick={() => rememberStudioProject(selectedProject.project_id)}
                              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                            >
                              <ExternalLink size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                              Lihat Pratonton
                            </Link>
                          ) : null}
                          <Link
                            to="/studio/laman"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <Settings size={14} className="text-[#6B7280]" aria-hidden="true" />
                            Urus Penerbitan
                          </Link>
                        </>
                      ) : (
                        <>
                          <Link
                            to="/wizard?new=1"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                          >
                            <Sparkles size={14} aria-hidden="true" />
                            Bina / Jana Laman
                          </Link>
                          <Link
                            to="/studio/laman"
                            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F5F4F0]"
                          >
                            <Globe size={14} className="text-[#6B7280]" aria-hidden="true" />
                            Urus Laman Web
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Status Strip */}
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#E5E3DC] pt-3.5 text-xs text-[#4B5563]">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`size-2 rounded-full ${
                        websiteStatus?.tone === "published"
                          ? "bg-[#0B7A5C]"
                          : websiteStatus?.tone === "failed"
                            ? "bg-red-500"
                            : "bg-amber-500"
                      }`}
                      aria-hidden="true"
                    />
                    {websiteStatus?.tone === "published"
                      ? "Penerbitan aktif"
                      : websiteStatus?.tone === "generating"
                        ? "Penjanaan sedang berjalan"
                        : websiteStatus?.tone === "failed"
                          ? "Penjanaan perlu tindakan"
                          : "Belum diterbitkan"}
                  </span>
                  {websiteStatus?.tone === "published" ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#0B7A5C]" aria-hidden="true" />
                      SSL aktif
                    </span>
                  ) : null}
                  {lastUpdatedDateLabel ? (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-[#9CA3AF]" aria-hidden="true" />
                      Dikemas kini {lastUpdatedDateLabel}
                    </span>
                  ) : null}
                </div>
              </section>

              {/* Performance Metrics Row — Honest Empty States (No Fake Stats) */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <Users size={16} aria-hidden="true" />
                    </div>
                    <p className="text-xs font-medium text-[#4B5563]">Pelawat bulan ini</p>
                  </div>
                  <p className="vw-tabular-nums mt-3 text-2xl font-bold text-[#111827]">—</p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">{analyticsEmptyCaption}</p>
                </div>

                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <MessageCircle size={16} aria-hidden="true" />
                    </div>
                    <p className="text-xs font-medium text-[#4B5563]">Klik WhatsApp</p>
                  </div>
                  <p className="vw-tabular-nums mt-3 text-2xl font-bold text-[#111827]">—</p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">{analyticsEmptyCaption}</p>
                </div>

                <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4">
                  <div className="flex items-center gap-2.5">
                    <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                      <Monitor size={16} aria-hidden="true" />
                    </div>
                    <p className="text-xs font-medium text-[#4B5563]">Paparan halaman</p>
                  </div>
                  <p className="vw-tabular-nums mt-3 text-2xl font-bold text-[#111827]">—</p>
                  <p className="mt-1 text-[11px] text-[#6B7280]">{analyticsEmptyCaption}</p>
                </div>
              </div>

              {/* Akses Pantas */}
              <section aria-labelledby="akses-pantas-title">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-[#0B7A5C]" aria-hidden="true" />
                  <h2 id="akses-pantas-title" className="text-base font-bold text-[#111827]">
                    Akses Pantas
                  </h2>
                </div>
                <div className="mt-3 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                  {editorBlockedReason ? (
                    <div
                      aria-disabled="true"
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-[#F9F8F5] p-4 opacity-75"
                    >
                      <div>
                        <div className="grid size-9 place-items-center rounded-xl bg-[#E5E3DC] text-[#6B7280]">
                          <PenLine size={16} aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-[#374151]">Edit Website</h3>
                        <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                          {websiteStatus?.tone === "generating"
                            ? "Tersedia selepas penjanaan selesai."
                            : "Belum tersedia untuk projek ini."}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <Link
                      to={editorHref}
                      onClick={() => rememberStudioProject(selectedProject.project_id)}
                      className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                    >
                      <div>
                        <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                          <PenLine size={16} aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-[#111827]">Edit Website</h3>
                        <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                          Sunting laman web anda dengan editor visual (GrapesJS).
                        </p>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                          <ChevronRight size={14} aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  )}

                  {editorBlockedReason ? (
                    <div
                      aria-disabled="true"
                      className="flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-[#F9F8F5] p-4 opacity-75"
                    >
                      <div>
                        <div className="grid size-9 place-items-center rounded-xl bg-[#E5E3DC] text-[#6B7280]">
                          <Layers size={16} aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-[#374151]">Urus Kandungan</h3>
                        <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                          {websiteStatus?.tone === "generating"
                            ? "Tersedia selepas penjanaan selesai."
                            : "Belum tersedia untuk projek ini."}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <Link
                      to={editorHref}
                      onClick={() => rememberStudioProject(selectedProject.project_id)}
                      className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                    >
                      <div>
                        <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                          <Layers size={16} aria-hidden="true" />
                        </div>
                        <h3 className="mt-3 text-sm font-semibold text-[#111827]">Urus Kandungan</h3>
                        <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                          Kemaskini teks, gambar, produk atau perkhidmatan.
                        </p>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                          <ChevronRight size={14} aria-hidden="true" />
                        </span>
                      </div>
                    </Link>
                  )}

                  <Link
                    to="/studio/analitik"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div>
                      <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <BarChart3 size={16} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[#111827]">Lihat Analitik</h3>
                      <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                        Pantau pelawat, paparan halaman dan klik WhatsApp.
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>

                  <Link
                    to="/studio/laman"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E3DC] bg-white p-4 transition-colors hover:border-[#0B7A5C]/50"
                  >
                    <div>
                      <div className="grid size-9 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                        <Globe size={16} aria-hidden="true" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-[#111827]">Tetapan Domain</h3>
                      <p className="mt-1 text-xs leading-4.5 text-[#6B7280]">
                        Urus subdomain, SSL dan tetapan penerbitan.
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <span className="grid size-6 place-items-center rounded-full bg-[#EDF7F2] text-[#0B7A5C] transition-transform group-hover:translate-x-0.5">
                        <ChevronRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                </div>
              </section>
            </div>

            {/* Right 4 columns */}
            <aside className="space-y-5 lg:col-span-4">
              {/* Pelan Semasa */}
              <section
                aria-labelledby="pelan-semasa-active-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5"
              >
                {isPlanLoading ? (
                  <div className="space-y-3" aria-busy="true">
                    <div className="h-5 w-28 animate-pulse rounded bg-[#E5E3DC]" />
                    <div className="h-7 w-24 animate-pulse rounded bg-[#E5E3DC]" />
                    <div className="h-16 animate-pulse rounded-xl bg-[#F3F2EC]" />
                  </div>
                ) : isPlanError ? (
                  <div>
                    <div className="flex items-center gap-3">
                      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-500">
                        <Crown size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-[#6B7280]">Pelan semasa</p>
                        <h2 id="pelan-semasa-active-title" className="text-sm font-bold text-[#111827]">
                          Tidak tersedia
                        </h2>
                      </div>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                      Maklumat pelan tidak tersedia buat masa ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => void refreshTenant()}
                      className="mt-4 inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      Muat Semula
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-500">
                          <Crown size={20} aria-hidden="true" />
                        </div>
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">Pelan semasa</p>
                          <h2
                            id="pelan-semasa-active-title"
                            className="text-xl font-bold text-[#111827]"
                          >
                            {planName}
                          </h2>
                        </div>
                      </div>
                      <span className="rounded-full bg-[#EDF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#0B7A5C]">
                        {planBadge}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-5 text-[#6B7280]">{planDescription}</p>

                    <div className="mt-4 rounded-xl border border-[#E5E3DC] bg-[#F9F8F5] p-3.5">
                      <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                        <Monitor size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                        <span>Penggunaan laman web</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-[#111827]">
                        {usedWebsites} daripada {maxWebsites} laman web
                      </p>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5E3DC]">
                        <div
                          className="h-full rounded-full bg-[#0B7A5C] transition-all duration-300"
                          style={{ width: `${Math.max(quotaPct, 6)}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      to="/studio/langganan"
                      className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                    >
                      <ExternalLink size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                      Lihat pelan
                    </Link>
                  </>
                )}
              </section>

              {/* Aktiviti Terkini */}
              <section
                aria-labelledby="aktiviti-terkini-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5"
              >
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-[#6B7280]" aria-hidden="true" />
                  <h2 id="aktiviti-terkini-title" className="text-base font-bold text-[#111827]">
                    Aktiviti Terkini
                  </h2>
                </div>

                {recentActivities.length === 0 ? (
                  <p className="mt-3 text-xs leading-5 text-[#6B7280]">
                    Belum ada aktiviti direkodkan. Aktiviti akan dipaparkan selepas anda menyunting atau menerbitkan laman web.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3.5">
                    {recentActivities.map((act) => (
                      <li key={act.id} className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                            <act.icon size={15} aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#111827]">
                              {act.title}
                            </p>
                            <p className="truncate text-[11px] text-[#6B7280]">{act.detail}</p>
                          </div>
                        </div>
                        {act.dateLabel ? (
                          <div className="shrink-0 text-right text-[11px] text-[#6B7280]">
                            <p>{act.dateLabel}</p>
                            {act.timeLabel ? <p>{act.timeLabel}</p> : null}
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Perlukan bantuan? */}
              <section
                aria-labelledby="bantuan-active-title"
                className="rounded-2xl border border-[#E5E3DC] bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#EDF7F2] text-[#0B7A5C]">
                    <Headphones size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="bantuan-active-title" className="text-base font-bold text-[#111827]">
                      Perlukan bantuan?
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-[#6B7280]">
                      Dapatkan panduan, tutorial atau bantuan langsung daripada pasukan GOSME.
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <Link
                    to="/templates"
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] transition-colors hover:bg-[#F5F4F0]"
                  >
                    <BookOpen size={14} className="text-[#0B7A5C]" aria-hidden="true" />
                    Pusat Bantuan
                  </Link>
                  <Link
                    to="/studio/tiket"
                    className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0B7A5C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#09644B]"
                  >
                    <Mail size={14} aria-hidden="true" />
                    Hantar Tiket
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        </div>
      )}
    </StudioShell>
  );
}
