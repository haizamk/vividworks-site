import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/Button.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { generationStatusLabel, type ProjectListItem } from "../../lib/projectApi.ts";
import { rememberStudioProject, studioEditorPath, studioPreviewPathForGeneration } from "../../lib/studioProjectRoutes.ts";
import { demoUser } from "../demo.ts";
import { isProductionLaravelApi, isProductionW1Enabled, projectsListIntro } from "../../lib/saasStudioEnvironment.ts";
import { StudioShell } from "./Shell.tsx";

const OFFICIAL_TEMPLATE_PREVIEWS = new Set([
  "minimal-clean",
  "premium-luxury",
  "modern-commerce",
  "corporate-pro",
  "food-restaurant",
  "creative-tech",
]);

function templatePreviewSrc(templateId: string | null): string {
  if (templateId && OFFICIAL_TEMPLATE_PREVIEWS.has(templateId)) {
    return `/templates/${templateId}-desktop.svg`;
  }
  return "/templates/minimal-clean-desktop.svg";
}

function projectStatusBadge(project: ProjectListItem): string {
  const generation = project.latest_generation;
  if (!generation) return "baru";
  if (generation.has_sitespec) return "SiteSpec";
  if (generation.status === "completed") return "Selesai";
  if (generation.status === "failed") return "Gagal";
  if (generation.status === "invoking" || generation.status === "pending_invoke") return "Diproses";
  return generation.status;
}

function ProjectCard({ project }: { project: ProjectListItem }) {
  const statusText = project.latest_generation
    ? generationStatusLabel(project.latest_generation)
    : "Tiada penjanaan direkodkan untuk projek ini.";

  function openEditor() {
    rememberStudioProject(project.project_id);
  }

  const generationId =
    project.latest_generation?.has_sitespec === true ? project.latest_generation.generation_id : null;

  return (
    <article className="rounded-3xl border border-fp-line bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{project.display_name}</h2>
          <p className="text-sm text-fp-muted">{project.project_id}</p>
          {project.selected_template_id ? (
            <p className="mt-1 text-xs text-fp-muted">Templat: {project.selected_template_id}</p>
          ) : null}
        </div>
        <span className="rounded-full bg-fp-indigo-soft px-3 py-1 text-xs font-semibold text-fp-indigo">
          {projectStatusBadge(project)}
        </span>
      </div>
      <img
        src={templatePreviewSrc(project.selected_template_id)}
        alt=""
        className="mt-4 aspect-[16/7] w-full rounded-2xl border border-fp-line object-cover object-top"
      />
      <p className="mt-4 text-sm leading-6 text-fp-muted">{statusText}</p>
      {project.latest_generation?.status === "invoking" && project.latest_generation.has_sitespec !== true ? (
        <p className="mt-2 text-xs leading-5 text-fp-muted">
          {isProductionLaravelApi() && !isProductionW1Enabled()
            ? "Pada production, penjanaan AI tidak menghubungi W1 (Mode B). Untuk SiteSpec AI, gunakan persekitaran staging; terbitan URL production untuk kandungan yang sudah ada."
            : "Jika status kekal lama tanpa SiteSpec, cipta penjanaan baharu melalui wizard (tunggu sehingga ~3 minit pada W1)."}
        </p>
      ) : null}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link
          to={studioEditorPath(project.project_id)}
          onClick={openEditor}
          className="inline-flex h-11 items-center justify-center rounded-xl bg-fp-indigo px-4 text-sm font-semibold text-white"
        >
          Buka editor
        </Link>
        {generationId ? (
          <Link
            to={studioPreviewPathForGeneration(generationId)}
            onClick={openEditor}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-fp-line bg-white px-4 text-sm font-semibold text-fp-ink"
          >
            Pratonton dalam Studio
          </Link>
        ) : null}
      </div>
    </article>
  );
}

export function SitesPage() {
  const { state, apiConfigured, authenticated, page, setPage, perPage, hasInProgress, refresh } =
    useBackendProjectList();
  const [note, setNote] = useState("Laman ini contoh. Ia belum diterbitkan.");
  const showApiList = apiConfigured && authenticated && state.kind !== "idle";
  const meta = state.kind === "ready" ? state.result.meta : null;
  const showPagination = meta !== null && meta.last_page > 1;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`https://${demoUser.host}`);
      setNote("Pautan contoh disalin. Domain itu tidak wujud.");
    } catch {
      setNote("Papan keratan tidak tersedia. Pautan contoh tidak disalin.");
    }
  }

  return (
    <StudioShell title="Laman web saya">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-fp-muted">
          {showApiList ? projectsListIntro() : "Satu kad demo. Tiada senarai laman dari pelayan."}
        </p>
        <Button href="/wizard?new=1" variant="indigo">
          Bina laman baharu
        </Button>
      </div>

      {showApiList && state.kind === "loading" ? (
        <p className="text-sm text-fp-muted">Memuatkan projek…</p>
      ) : null}

      {showApiList && hasInProgress ? (
        <p className="mb-3 text-xs text-fp-muted">Status diproses dikemas kini automatik setiap 12 saat.</p>
      ) : null}

      {showApiList && state.kind === "error" ? (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{state.message}</p>
      ) : null}

      {showApiList && state.kind === "ready" && state.result.data.length > 0 ? (
        <div className="flex flex-col gap-4">
          {state.result.data.map((project) => (
            <ProjectCard key={project.project_id} project={project} />
          ))}
          <div className="flex flex-col gap-3 border-t border-fp-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-fp-muted">
              {meta
                ? `Halaman ${meta.current_page} / ${meta.last_page} · ${meta.total} projek (${perPage} setiap halaman)`
                : null}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!showPagination || page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-fp-line px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                disabled={!showPagination || (meta !== null && page >= meta.last_page)}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-fp-line px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Seterusnya
              </button>
              <button
                type="button"
                onClick={() => void refresh()}
                className="inline-flex h-10 items-center justify-center rounded-xl border border-fp-indigo/30 bg-fp-indigo-soft px-4 text-sm font-semibold text-fp-indigo"
              >
                Muat semula
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showApiList && state.kind === "ready" && state.result.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-fp-indigo bg-white px-4 py-6 text-sm leading-6 text-fp-muted">
          Tiada projek lagi. Gunakan wizard untuk mencipta projek pertama anda.
        </p>
      ) : null}

      {!showApiList ? (
        <article className="rounded-3xl border border-fp-line bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{demoUser.business}</h2>
              <p className="text-sm text-fp-muted">{demoUser.host}</p>
            </div>
            <span className="rounded-full bg-fp-indigo-soft px-3 py-1 text-xs font-semibold text-fp-indigo">Draf demo</span>
          </div>
          <img
            src="/templates/food-restaurant-desktop.svg"
            alt=""
            className="mt-4 aspect-[16/7] w-full rounded-2xl border border-fp-line object-cover object-top"
          />
          <p role="status" className="mt-4 text-sm text-fp-muted">
            {note}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="indigoSecondary" onClick={copy}>
              Salin URL contoh
            </Button>
            <Button variant="indigoSecondary" onClick={() => setNote("Lawatan dibatalkan. Laman demo belum diterbitkan.")}>
              Lawati
            </Button>
            <Link
              to="/studio/editor"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-fp-indigo px-4 text-sm font-semibold text-white"
            >
              Buka editor
            </Link>
          </div>
        </article>
      ) : null}
    </StudioShell>
  );
}