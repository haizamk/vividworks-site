import { useState } from "react";
import { Alert } from "../../components/ui/Alert.tsx";
import { Badge, type BadgeTone } from "../../components/ui/Badge.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Card } from "../../components/ui/Card.tsx";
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

function templatePreviewSrc(templateId: string | null): string {
  if (templateId && OFFICIAL_TEMPLATE_PREVIEWS.has(templateId)) {
    return `/templates/${templateId}-desktop.svg`;
  }
  return "/templates/minimal-clean-desktop.svg";
}

function projectStatusMeta(project: ProjectListItem): { label: string; tone: BadgeTone } {
  const generation = project.latest_generation;
  if (!generation) return { label: "Baru", tone: "neutral" };
  if (generation.has_sitespec) return { label: "SiteSpec", tone: "success" };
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

  return (
    <article className="border border-[#E8EAE8] bg-white p-6 transition-colors duration-150 hover:border-[#051303]/35">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold tracking-tight text-[#051303]">{project.display_name}</h2>
          <p className="mt-0.5 font-mono text-xs text-[#52525B]">{project.project_id}</p>
          {project.selected_template_id ? (
            <p className="mt-1 font-mono text-[11px] text-[#0F6B54] uppercase">
              Templat · {project.selected_template_id}
            </p>
          ) : null}
        </div>
        <Badge tone={badge.tone} dot>
          {badge.label}
        </Badge>
      </div>
      <div className="mt-4 overflow-hidden border border-[#E8EAE8] bg-[#F9F9F8]">
        <img
          src={templatePreviewSrc(project.selected_template_id)}
          alt=""
          className="aspect-[16/7] w-full object-cover object-top"
        />
      </div>
      <p className="mt-4 text-sm leading-6 text-[#52525B]">{statusText}</p>
      {project.latest_generation?.status === "invoking" && project.latest_generation.has_sitespec !== true ? (
        <p className="mt-2 text-xs leading-5 text-[#52525B]">
          {isProductionLaravelApi() && !isProductionW1Enabled()
            ? "Pada production, penjanaan AI tidak menghubungi W1 (Mode B). Untuk SiteSpec AI, gunakan persekitaran staging; terbitan URL production untuk kandungan yang sudah ada."
            : "Jika status kekal lama tanpa SiteSpec, cipta penjanaan baharu melalui wizard (tunggu sehingga ~3 minit pada W1)."}
        </p>
      ) : null}
      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Button href={studioEditorPath(project.project_id)} variant="gosme" shape="full" onClick={openEditor}>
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
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">
          {showApiList ? projectsListIntro() : "Satu kad demo. Tiada senarai laman dari pelayan."}
        </p>
        <Button href="/wizard?new=1" variant="gosme">
          Bina laman baharu
        </Button>
      </div>

      {showApiList && state.kind === "loading" ? (
        <p className="text-sm text-muted">Memuatkan projek…</p>
      ) : null}

      {showApiList && hasInProgress ? (
        <Alert tone="info" className="mb-4">
          Status diproses dikemas kini automatik setiap 12 saat.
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
