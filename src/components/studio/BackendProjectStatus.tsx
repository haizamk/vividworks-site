import { Link } from "react-router-dom";
import { GenerationPreviewButton } from "./GenerationPreviewButton.tsx";
import { useBackendProject } from "../../hooks/useBackendProject.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";
import { studioEditorPath } from "../../lib/studioProjectRoutes.ts";

type BackendProjectStatusProps = {
  projectId?: string | null;
  compact?: boolean;
};

export function BackendProjectStatus({ projectId, compact = false }: BackendProjectStatusProps) {
  const { state, statusLabel, projectId: resolvedId } = useBackendProject(projectId);

  if (!resolvedId) {
    return (
      <p className="rounded-2xl border border-dashed border-fp-line bg-white px-4 py-3 text-sm text-fp-muted">
        Tiada projek API aktif. Pilih projek di{" "}
        <Link to="/studio/laman" className="font-semibold text-fp-indigo underline-offset-4 hover:underline">
          Laman Web Saya
        </Link>{" "}
        atau mulakan{" "}
        <Link to="/wizard?new=1" className="font-semibold text-fp-indigo underline-offset-4 hover:underline">
          wizard
        </Link>
        .
      </p>
    );
  }

  if (state.kind === "loading" || state.kind === "idle") {
    return (
      <p className="rounded-2xl border border-fp-line bg-white px-4 py-3 text-sm text-fp-muted" role="status">
        Memuatkan projek {resolvedId}…
      </p>
    );
  }

  if (state.kind === "error") {
    return (
      <p className="rounded-2xl border border-[#fecaca] bg-[#fff1f2] px-4 py-3 text-sm text-[#9f1239]" role="alert">
        {state.message}
      </p>
    );
  }

  const { project, generation } = state;

  return (
    <section
      className={
        compact
          ? "rounded-2xl border border-fp-line bg-fp-indigo-soft px-4 py-3 text-sm"
          : "rounded-2xl border border-fp-line bg-white px-4 py-4 text-sm"
      }
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-fp-muted">Projek API</p>
      <p className="mt-1 font-bold">{project.display_name}</p>
      <p className="text-fp-muted">
        ID: <span className="font-mono text-xs">{project.project_id}</span>
      </p>
      {project.selected_template_id ? (
        <p className="mt-1 text-fp-muted">Templat: {project.selected_template_id}</p>
      ) : null}
      <p className="mt-3">
        <Link
          to={studioEditorPath(project.project_id)}
          className="text-sm font-semibold text-fp-indigo underline-offset-4 hover:underline"
        >
          Buka editor untuk projek ini
        </Link>
      </p>
      {generation ? (
        <div className="mt-3 rounded-xl bg-fp-surface px-3 py-2">
          <p className="font-semibold">Status penjanaan</p>
          <p className="mt-1 text-fp-muted">
            <span className="font-mono text-xs">{generation.generation_id}</span> ·{" "}
            <strong>{generation.status}</strong>
            {generation.attempt_status ? ` / ${generation.attempt_status}` : ""}
          </p>
          <p className="mt-2 leading-6">{statusLabel}</p>
          {generation.has_sitespec ? (
            <>
              <p className="mt-2 font-semibold text-[#166534]">SiteSpec disimpan pada pelayan.</p>
              {laravelIdentityApiBase() ? (
                <GenerationPreviewButton generationId={generation.generation_id} />
              ) : null}
            </>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-fp-muted">Belum ada rekod penjanaan untuk projek ini.</p>
      )}
    </section>
  );
}