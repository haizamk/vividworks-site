import { useEffect, useState } from "react";
import { Alert } from "../../components/ui/Alert.tsx";
import { Badge, type BadgeTone } from "../../components/ui/Badge.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
import { ProjectLiveThumbnail } from "../../components/studio/ProjectLiveThumbnail.tsx";
import { useBackendProjectList } from "../../hooks/useBackendProjectList.ts";
import { postOnboarding } from "../../lib/identityApi.ts";
import { generationStatusLabel, type ProjectListItem } from "../../lib/projectApi.ts";
import { rememberStudioProject, studioEditorPath, studioPreviewPathForGeneration } from "../../lib/studioProjectRoutes.ts";
import { demoUser } from "../demo.ts";
import { projectsListIntro } from "../../lib/saasStudioEnvironment.ts";
import { StudioShell } from "./Shell.tsx";

function projectStatusMeta(project: ProjectListItem): { label: string; tone: BadgeTone } {
  const generation = project.latest_generation;
  if (!generation) return { label: "Baru", tone: "neutral" };
  if (generation.has_sitespec) return { label: "Sedia", tone: "success" };
  if (generation.status === "completed") return { label: "Selesai", tone: "success" };
  if (generation.status === "failed") return { label: "Gagal", tone: "danger" };
  if (generation.status === "invoking" || generation.status === "pending_invoke") {
    return { label: "Diproses", tone: "warning" };
  }
  return { label: generation.status, tone: "gosme" };
}

function ProjectCard({ project }: { project: ProjectListItem }) {
  const statusText = project.latest_generation
    ? generationStatusLabel(project.latest_generation)
    : "Tiada penjanaan direkodkan untuk projek ini.";
  const badge = projectStatusMeta(project);

  function openEditor() {
    rememberStudioProject(project.project_id);
  }

  const generationId =
    project.latest_generation?.has_sitespec === true ? project.latest_generation.generation_id : null;
  const publication = project.publication ?? null;
  const publishedHost =
    publication?.slug && publication.parent_host
      ? `${publication.slug}.${publication.parent_host}`
      : null;
  const publishedUrl =
    publication?.published && publication.site_url ? publication.site_url : null;

  return (
    <article className="border border-[#E8EAE8] bg-white p-6 transition-colors duration-150 hover:border-[#051303]/35">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-[#051303]">{project.display_name}</h2>
          {publishedUrl && publishedHost ? (
            <a
              href={publishedUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-block break-all font-mono text-xs font-semibold text-[#0F6B54] hover:underline"
            >
              {publishedHost}
            </a>
          ) : (
            <p className="mt-0.5 font-mono text-xs text-[#52525B]">{project.project_id}</p>
          )}
          {project.selected_template_id ? (
            <p className="mt-1 font-mono text-[11px] text-[#0F6B54] uppercase">
              Templat · {project.selected_template_id}
            </p>
          ) : null}
        </div>
        <Badge tone={publishedUrl ? "success" : badge.tone} dot>
          {publishedUrl ? "Diterbitkan" : badge.label}
        </Badge>
      </div>
      <div className="mt-4 overflow-hidden border border-[#E8EAE8] bg-[#F9F9F8]">
        <ProjectLiveThumbnail project={project} aspectClass="aspect-[16/7]" />
      </div>
      <p className="mt-4 text-sm leading-6 text-[#52525B]">{statusText}</p>
      {project.latest_generation?.status === "invoking" && project.latest_generation.has_sitespec !== true ? (
        <p className="mt-2 text-xs leading-5 text-[#52525B]">
          Reka bentuk sedang dijana. Proses ini mungkin mengambil masa beberapa minit.
        </p>
      ) : null}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        {publishedUrl ? (
          <a
            href={publishedUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#0F6B54] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0B5643]"
          >
            Lihat Laman Web
          </a>
        ) : null}
        <Button
          href={studioEditorPath(project.project_id)}
          variant={publishedUrl ? "gosmeSecondary" : "gosme"}
          shape="full"
          onClick={openEditor}
        >
          Buka Editor
        </Button>
        {generationId ? (
          <Button
            href={studioPreviewPathForGeneration(generationId)}
            variant="gosmeSecondary"
            shape="full"
            onClick={openEditor}
          >
            Pratonton dalam Studio
          </Button>
        ) : null}
      </div>
    </article>
  );
}

export function SitesPage() {
  const { state, apiConfigured, authenticated, page, setPage, perPage, hasInProgress, refresh } =
    useBackendProjectList();
  const [note, setNote] = useState("Laman ini contoh. Ia belum diterbitkan.");
  const [isFreePlan, setIsFreePlan] = useState(false);
  const showApiList = apiConfigured && authenticated && state.kind !== "idle";
  const meta = state.kind === "ready" ? state.result.meta : null;
  const projectCount = meta?.total ?? (state.kind === "ready" ? state.result.data.length : 0);
  const starterLimitReached = showApiList && isFreePlan && projectCount >= 1;
  const showPagination = meta !== null && meta.last_page > 1;

  useEffect(() => {
    if (!apiConfigured || !authenticated) return;
    let cancelled = false;
    void postOnboarding()
      .then((res) => {
        if (cancelled) return;
        const plan = (res?.plan_code ?? "starter").toLowerCase();
        setIsFreePlan(plan === "starter" || plan === "free");
      })
      .catch(() => {
        // ignore transient errors
      });
    return () => {
      cancelled = true;
    };
  }, [apiConfigured, authenticated]);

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
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {showApiList ? projectsListIntro() : "Satu kad demo. Tiada senarai laman dari pelayan."}
        </p>
        {starterLimitReached ? (
          <Button href="/studio/langganan" variant="gosme">
            Naik Taraf Pelan
          </Button>
        ) : (
          <Button href="/wizard?new=1" variant="gosme">
            Bina laman baharu
          </Button>
        )}
      </div>

      {showApiList && state.kind === "loading" ? (
        <p className="text-sm text-muted">Memuatkan projek…</p>
      ) : null}

      {starterLimitReached ? (
        <Alert tone="warning" className="mb-4" title="Kuota Pelan Starter Penuh">
          Pelan Starter (Percuma) menyokong 1 laman web. Untuk membina laman web baharu, sila{" "}
          <a href="/studio/langganan" className="font-semibold underline">
            naik taraf ke Pelan Grow
          </a>
          .
        </Alert>
      ) : null}

      {showApiList && hasInProgress ? (
        <Alert tone="info" className="mb-4">
          Status penjanaan dikemas kini secara automatik.
        </Alert>
      ) : null}

      {showApiList && state.kind === "error" ? (
        <Alert tone="danger" className="mb-4">
          {state.message}
        </Alert>
      ) : null}

      {showApiList && state.kind === "ready" && state.result.data.length > 0 ? (
        <div className="flex flex-col gap-4">
          {state.result.data.map((project) => (
            <ProjectCard key={project.project_id} project={project} />
          ))}
          <div className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="vw-tabular-nums text-xs text-muted">
              {meta
                ? `Halaman ${meta.current_page} / ${meta.last_page} · ${meta.total} projek (${perPage} setiap halaman)`
                : null}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="gosmeSecondary"
                size="sm"
                disabled={!showPagination || page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                variant="gosmeSecondary"
                size="sm"
                disabled={!showPagination || (meta !== null && page >= meta.last_page)}
                onClick={() => setPage((current) => current + 1)}
              >
                Seterusnya
              </Button>
              <Button variant="gosmeGhost" size="sm" onClick={() => void refresh()}>
                Muat semula
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {showApiList && state.kind === "ready" && state.result.data.length === 0 ? (
        <Card variant="outlined" className="border-dashed border-gosme/40 bg-white">
          <p className="text-sm leading-6 text-muted">
            Tiada projek lagi. Gunakan wizard untuk mencipta projek pertama anda di GOSME.
          </p>
          <div className="mt-4">
            <Button href="/wizard?new=1" variant="gosme" size="sm">
              Mulakan wizard
            </Button>
          </div>
        </Card>
      ) : null}

      {!showApiList ? (
        <Card as="article">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-vivid-navy">{demoUser.business}</h2>
              <p className="font-mono text-xs text-muted">{demoUser.host}</p>
            </div>
            <Badge tone="gosme">Draf demo</Badge>
          </div>
          <img
            src="/templates/food-restaurant-desktop.svg"
            alt=""
            className="mt-4 aspect-[16/7] w-full rounded-2xl border border-line object-cover object-top"
          />
          <p role="status" className="mt-4 text-sm text-muted">
            {note}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button variant="gosmeSecondary" onClick={copy}>
              Salin URL contoh
            </Button>
            <Button variant="gosmeSecondary" onClick={() => setNote("Lawatan dibatalkan. Laman demo belum diterbitkan.")}>
              Lawati
            </Button>
            <Button href="/studio/editor" variant="gosme">
              Buka editor
            </Button>
          </div>
        </Card>
      ) : null}
    </StudioShell>
  );
}
