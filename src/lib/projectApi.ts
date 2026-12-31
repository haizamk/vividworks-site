import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase, type IdentityFieldErrors } from "./identityApi.ts";
import { generationInvokingLabel } from "./saasStudioEnvironment.ts";

export type ProjectProfilePayload = {
  business_name?: string | null;
  primary_whatsapp?: string | null;
  primary_email?: string | null;
  primary_phone?: string | null;
  business_address?: string | null;
};

export type ProjectCreatePayload = {
  display_name: string;
  selected_template_id: string;
  creation_request_id: string;
  profile?: ProjectProfilePayload;
};

export type ProjectCreateResult = {
  message: string;
  project_id: string;
  public_id: string;
  display_name: string;
  selected_template_id: string | null;
};

export type GenerationSummary = {
  generation_id: string;
  request_id: string;
  status: string;
  attempt_status: string | null;
  has_sitespec: boolean;
  has_grapes_draft?: boolean;
};

export type GenerationGrapesDraft = {
  generation_id: string;
  project_id: string;
  html: string;
  css: string;
  saved_at: string | null;
};

export type StoreGrapesDraftResult = {
  received: boolean;
  generation_id: string;
  project_id: string;
  saved_at: string;
  has_grapes_draft: boolean;
  preview_updated: boolean;
};

export type ProjectPublicationSummary = {
  published: boolean;
  slug: string;
  parent_host: string;
  active_release_id: string | null;
  site_url: string;
};

export type ProjectRecord = {
  project_id: string;
  public_id: string;
  display_name: string;
  selected_template_id: string | null;
  latest_generation: GenerationSummary | null;
  publication?: ProjectPublicationSummary | null;
};

export type ProjectSuiteModuleSummary = {
  key: string;
  label: string;
  studio_path: string;
};

export type ProjectListStatusFilter = "all" | "live" | "unpublished" | "trash";
export type ProjectListTypeFilter = "all" | "builder" | "suite";

export type ProjectListCounts = {
  all: number;
  live: number;
  unpublished: number;
  trash: number;
};

export type ProjectListItem = ProjectRecord & {
  created_at: string | null;
  updated_at?: string | null;
  deleted_at?: string | null;
  latest_release_id?: string | null;
  suite_module?: ProjectSuiteModuleSummary | null;
};

export type ProjectListResult = {
  data: ProjectListItem[];
  meta: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    counts?: ProjectListCounts;
  };
};

export type DesignGenerationPayload = {
  project_id: string;
  request_id: string;
  page_count: number;
  package: "free" | "grow" | "pro" | "elite";
  design_mode: "template_inspired" | "from_scratch";
  language: "ms" | "en";
  business: {
    name: string;
    category: string;
    description: string;
  };
  template_inspiration?: {
    template_id: string;
  };
};

export type DesignGenerationResult = {
  received: boolean;
  applied?: boolean;
  delivery_classification?: string;
  generation_id?: string;
  request_id?: string;
  status?: string;
  attempt_status?: string;
  has_sitespec?: boolean;
  error_code?: string;
  message?: string;
  errors?: IdentityFieldErrors;
};

function apiBase(): string {
  return laravelIdentityApiBase();
}

function missingApiError(): IdentityApiError {
  return new IdentityApiError(
    "Konfigurasi API belum disediakan. Hubungi sokongan jika masalah berterusan.",
    {},
    0,
  );
}

async function parseJsonBody(response: Response): Promise<Record<string, unknown> | null> {
  return (await response.json().catch(() => null)) as Record<string, unknown> | null;
}

function throwFromResponse(response: Response, body: Record<string, unknown> | null, fallback: string): never {
  const errors = (body?.errors as IdentityFieldErrors | undefined) ?? {};
  const message =
    (typeof body?.message === "string" ? body.message : undefined) ??
    Object.values(errors)
      .flat()
      .find((entry) => typeof entry === "string") ??
    fallback;

  if (response.status === 401) {
    clearAuthSession();
  }

  throw new IdentityApiError(message, errors, response.status);
}

function requireToken(): string {
  const token = getBearerToken();
  if (!token) {
    clearAuthSession();
    throw new IdentityApiError("Sesi tamat. Sila log masuk semula.", {}, 401);
  }
  return token;
}

export async function postProject(payload: ProjectCreatePayload): Promise<ProjectCreateResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects`, {
    method: "POST",
    headers: authRequestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });

  const body = await parseJsonBody(response);
  if ((response.status === 201 || response.status === 200) && body) {
    return body as unknown as ProjectCreateResult;
  }
  throwFromResponse(response, body, "Gagal mencipta projek.");
}

export async function putProjectProfile(
  projectId: string,
  profile: ProjectProfilePayload,
): Promise<{ received: boolean; project_id: string; profile: ProjectProfilePayload }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}/profile`, {
    method: "PUT",
    headers: authRequestHeaders({ "Content-Type": "application/json", Accept: "application/json" }),
    body: JSON.stringify(profile),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as {
      received: boolean;
      project_id: string;
      profile: ProjectProfilePayload;
    };
  }
  throwFromResponse(response, body, "Gagal menyimpan maklumat hubungan projek.");
}

/** Refresh in-progress rows using GET /api/generations (authoritative has_sitespec). */
export async function enrichProjectListItems(items: ProjectListItem[]): Promise<ProjectListItem[]> {
  return Promise.all(
    items.map(async (item) => {
      const summary = item.latest_generation;
      if (!summary?.generation_id || !isGenerationInProgress(summary.status)) {
        return item;
      }
      try {
        const live = await getGeneration(summary.generation_id);
        return {
          ...item,
          latest_generation: {
            generation_id: live.generation_id,
            request_id: live.request_id,
            status: live.status,
            attempt_status: live.attempt_status,
            has_sitespec: live.has_sitespec,
          },
        };
      } catch {
        return item;
      }
    }),
  );
}

export async function listProjects(
  params: {
    page?: number;
    perPage?: number;
    status?: ProjectListStatusFilter;
    type?: ProjectListTypeFilter;
    search?: string;
  } = {},
): Promise<ProjectListResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.perPage) query.set("per_page", String(params.perPage));
  if (params.status && params.status !== "all") query.set("status", params.status);
  if (params.type && params.type !== "all") query.set("type", params.type);
  if (params.search && params.search.trim() !== "") query.set("search", params.search.trim());
  const suffix = query.size > 0 ? `?${query}` : "";

  const response = await fetch(`${base}/api/projects${suffix}`, {
    headers: authRequestHeaders(),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as ProjectListResult;
  }
  throwFromResponse(response, body, "Gagal memuatkan senarai projek.");
}

export async function renameProject(
  projectId: string,
  displayName: string,
): Promise<{ updated: boolean; project_id: string; display_name: string }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}/rename`, {
    method: "PUT",
    headers: authRequestHeaders({ "Content-Type": "application/json", Accept: "application/json" }),
    body: JSON.stringify({ display_name: displayName }),
  });
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { updated: boolean; project_id: string; display_name: string };
  }
  throwFromResponse(response, body, "Gagal menukar nama laman web.");
}

export async function unpublishProject(
  projectId: string,
): Promise<{ received: boolean; published: boolean }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(
    `${base}/api/projects/${encodeURIComponent(projectId)}/publication/unpublish`,
    {
      method: "POST",
      headers: authRequestHeaders({ Accept: "application/json" }),
    },
  );
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { received: boolean; published: boolean };
  }
  throwFromResponse(response, body, "Gagal menyahaktifkan laman web.");
}

export async function republishProject(
  projectId: string,
  slug: string,
  releaseId: string,
): Promise<{ published: boolean; slug: string; urls: { site_url: string } }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(
    `${base}/api/projects/${encodeURIComponent(projectId)}/publication`,
    {
      method: "PUT",
      headers: authRequestHeaders({ "Content-Type": "application/json", Accept: "application/json" }),
      body: JSON.stringify({ slug, release_id: releaseId }),
    },
  );
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { published: boolean; slug: string; urls: { site_url: string } };
  }
  throwFromResponse(response, body, "Gagal menerbitkan semula laman web.");
}

export async function trashProject(
  projectId: string,
): Promise<{ trashed: boolean; project_id: string; message?: string }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}`, {
    method: "DELETE",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { trashed: boolean; project_id: string; message?: string };
  }
  throwFromResponse(response, body, "Gagal memindahkan laman ke Recycle Bin.");
}

export async function restoreProject(
  projectId: string,
): Promise<{ restored: boolean; project_id: string; message?: string }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}/restore`, {
    method: "POST",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { restored: boolean; project_id: string; message?: string };
  }
  throwFromResponse(response, body, "Gagal memulihkan laman dari Recycle Bin.");
}

export async function forceDeleteProject(
  projectId: string,
): Promise<{ deleted: boolean; project_id: string; message?: string }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}/force`, {
    method: "DELETE",
    headers: authRequestHeaders({ "Content-Type": "application/json", Accept: "application/json" }),
    body: JSON.stringify({ confirm: true }),
  });
  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as { deleted: boolean; project_id: string; message?: string };
  }
  throwFromResponse(response, body, "Gagal memadam laman secara kekal.");
}

export async function getProject(projectId: string): Promise<ProjectRecord> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}`, {
    headers: authRequestHeaders(),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as ProjectRecord;
  }
  throwFromResponse(response, body, "Gagal memuatkan projek.");
}

export async function postDesignGeneration(payload: DesignGenerationPayload): Promise<DesignGenerationResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/ai/design-generations`, {
    method: "POST",
    headers: authRequestHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });

  const body = await parseJsonBody(response);
  if ((response.ok || response.status === 409) && body) {
    return body as unknown as DesignGenerationResult;
  }
  throwFromResponse(response, body, "Permintaan penjanaan gagal.");
}

export async function getGeneration(generationId: string): Promise<GenerationSummary & { project_id: string }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/generations/${encodeURIComponent(generationId)}`, {
    headers: authRequestHeaders(),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as GenerationSummary & { project_id: string };
  }
  throwFromResponse(response, body, "Gagal memuatkan status penjanaan.");
}

/**
 * Load generation summary from GET endpoints. Never infers SiteSpec from POST `applied`.
 */
export async function fetchAuthoritativeGenerationSummary(
  projectId: string,
  options: { generationId?: string; postResult?: DesignGenerationResult } = {},
): Promise<GenerationSummary & { project_id: string }> {
  const postHasSitespec = options.postResult?.has_sitespec;
  if (options.postResult && typeof postHasSitespec === "boolean") {
    const post = options.postResult;
    if (post.generation_id && post.request_id && post.status) {
      return {
        generation_id: post.generation_id,
        request_id: post.request_id,
        status: post.status,
        attempt_status: post.attempt_status ?? null,
        has_sitespec: postHasSitespec,
        project_id: projectId,
      };
    }
  }

  const generationId = options.generationId ?? options.postResult?.generation_id;
  if (generationId) {
    return getGeneration(generationId);
  }

  const project = await getProject(projectId);
  if (project.latest_generation) {
    return { ...project.latest_generation, project_id: projectId };
  }

  const post = options.postResult;
  return {
    generation_id: post?.generation_id ?? "",
    request_id: post?.request_id ?? "",
    status: post?.status ?? "unknown",
    attempt_status: post?.attempt_status ?? null,
    has_sitespec: false,
    project_id: projectId,
  };
}

export function isGenerationInProgress(status: string | undefined): boolean {
  if (!status) return true;
  const terminal = new Set(["completed", "failed", "expired", "rejected"]);
  return !terminal.has(status);
}

export function generationStatusLabel(
  summary: Partial<Pick<GenerationSummary, "status" | "attempt_status" | "has_sitespec">>,
): string {
  if (summary.has_sitespec === true) {
    return "SiteSpec tersedia pada pelayan (belum disunting dalam editor).";
  }
  if (summary.has_sitespec === false && summary.status === "completed") {
    return "Penjanaan ditanda lengkap; SiteSpec belum tersedia pada pelayan.";
  }
  if (summary.status === "invoking" || summary.status === "pending_invoke") {
    return generationInvokingLabel();
  }
  if (summary.status === "completed") {
    return "Penjanaan ditanda lengkap; ketersediaan SiteSpec tidak disahkan.";
  }
  if (summary.status === "failed") {
    return "Penjanaan gagal pada pelayan.";
  }
  return `Status pelayan: ${summary.status}${summary.attempt_status ? ` (${summary.attempt_status})` : ""}`;
}

export type GenerationRenderResult = {
  received: boolean;
  generation_id: string;
  project_id: string;
  manifest?: Record<string, unknown>;
  output_sha256?: string | null;
  preview?: {
    entry_path: string;
    entry_url: string;
    manifest_url: string;
  };
};

export async function postGenerationRender(generationId: string): Promise<GenerationRenderResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/generations/${encodeURIComponent(generationId)}/render`, {
    method: "POST",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as GenerationRenderResult;
  }
  throwFromResponse(response, body, "Gagal merender pratonton.");
}

export async function getGenerationGrapesDraft(generationId: string): Promise<GenerationGrapesDraft | null> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/generations/${encodeURIComponent(generationId)}/grapes-draft`, {
    headers: authRequestHeaders(),
  });

  const body = await parseJsonBody(response);
  if (response.status === 404) {
    return null;
  }
  if (response.ok && body) {
    return body as unknown as GenerationGrapesDraft;
  }
  throwFromResponse(response, body, "Gagal memuatkan draf Grapes.");
}

export async function putGenerationGrapesDraft(
  generationId: string,
  payload: { html: string; css?: string; rerender?: boolean },
): Promise<StoreGrapesDraftResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/generations/${encodeURIComponent(generationId)}/grapes-draft`, {
    method: "PUT",
    headers: authRequestHeaders({ "Content-Type": "application/json", Accept: "application/json" }),
    body: JSON.stringify(payload),
  });

  const body = await parseJsonBody(response);
  if (response.ok && body) {
    return body as unknown as StoreGrapesDraftResult;
  }
  throwFromResponse(response, body, "Gagal menyimpan draf Grapes.");
}

/** Authenticated HTML entry page for a rendered generation. */
export async function fetchGenerationPreviewHtml(generationId: string): Promise<string> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(
    `${base}/api/generations/${encodeURIComponent(generationId)}/preview/pages/index.html`,
    { headers: authRequestHeaders({ Accept: "text/html" }) },
  );

  if (response.status === 401) {
    clearAuthSession();
  }
  if (!response.ok) {
    const body = await parseJsonBody(response);
    throwFromResponse(response, body, "Pratonton HTML tidak tersedia.");
  }

  return response.text();
}

async function fetchPreviewAssetText(generationId: string, relativePath: string): Promise<string> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();
  const normalized = relativePath.replace(/^\.\//, "").replace(/^\//, "");
  const response = await fetch(
    `${base}/api/generations/${encodeURIComponent(generationId)}/preview/${normalized}`,
    { headers: authRequestHeaders({ Accept: "*/*" }) },
  );
  if (response.status === 401) {
    clearAuthSession();
  }
  if (!response.ok) {
    const body = await parseJsonBody(response);
    throwFromResponse(response, body, "Aset pratonton tidak tersedia.");
  }
  return response.text();
}

/**
 * Inline linked preview CSS so blob/srcdoc tabs render with styles (PREVIEW-URL-1 UX).
 */
export async function fetchSelfContainedPreviewHtml(generationId: string): Promise<string> {
  let html = await fetchGenerationPreviewHtml(generationId);
  const linkPattern = /<link\b[^>]*href=["'](\.\.\/[^"']+)["'][^>]*>/gi;
  const replacements: Array<{ full: string; rel: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = linkPattern.exec(html)) !== null) {
    replacements.push({ full: match[0], rel: match[1]! });
  }
  for (const { full, rel } of replacements) {
    if (!rel.includes("assets/") || !/\.css(\?|$)/i.test(rel)) continue;
    const css = await fetchPreviewAssetText(generationId, rel.replace(/^\.\.\//, ""));
    html = html.replace(full, `<style data-inlined-from="${rel}">\n${css}\n</style>`);
  }
  return html;
}

export type SiteReleasePublishResult = {
  received: boolean;
  release_id?: string;
  generation_id?: string;
  project_id?: string;
  output_sha256?: string;
  publish_parent_host?: string;
  publication?: {
    slug: string;
    parent_host: string;
    site_url: string;
  };
  publication_error?: Record<string, string[]>;
  urls?: {
    entry_path: string;
    entry_url: string;
    manifest_url: string;
    site_url?: string;
  };
};

export async function postGenerationPublish(
  generationId: string,
  options: { slug?: string } = {},
): Promise<SiteReleasePublishResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const requestBody =
    options.slug && options.slug.trim().length > 0
      ? JSON.stringify({ slug: options.slug.trim().toLowerCase() })
      : undefined;

  const response = await fetch(`${base}/api/generations/${encodeURIComponent(generationId)}/publish`, {
    method: "POST",
    headers: authRequestHeaders({
      Accept: "application/json",
      ...(requestBody ? { "Content-Type": "application/json" } : {}),
    }),
    body: requestBody,
  });

  const parsed = await parseJsonBody(response);
  if (response.status === 201 && parsed) {
    return parsed as unknown as SiteReleasePublishResult;
  }
  throwFromResponse(response, parsed, "Gagal menerbitkan laman.");
}

export type ProjectReleaseRow = {
  release_id: string;
  generation_id: string;
  output_sha256: string;
  created_at: string | null;
  is_active: boolean;
  urls?: { entry_url: string };
};

export type ProjectReleasesList = {
  project_id: string;
  active_release_id: string | null;
  publication?: ProjectPublicationSummary | null;
  releases: ProjectReleaseRow[];
};

export function resolveProjectPublicationUrl(options: {
  project?: { publication?: ProjectPublicationSummary | null } | null;
  releases?: ProjectReleasesList | null;
  preferredSlug?: string | null;
  fallbackTenantSlug?: string | null;
  fallbackParentHost?: string | null;
}): {
  slug: string | null;
  hostLabel: string | null;
  siteUrl: string | null;
  isPublished: boolean;
} {
  const defaultParentHost = options.fallbackParentHost?.trim() || "gosme.my";
  const pub = options.releases?.publication ?? options.project?.publication ?? null;

  if (pub && pub.slug && pub.slug.trim().length > 0) {
    const slug = pub.slug.trim().toLowerCase();
    const parentHost = pub.parent_host?.trim() || defaultParentHost;
    const hostLabel = `${slug}.${parentHost}`;
    const siteUrl = pub.site_url?.trim() || `https://${hostLabel}/`;
    const isPublished = Boolean(
      pub.published || pub.active_release_id || options.releases?.active_release_id,
    );
    return { slug, hostLabel, siteUrl, isPublished };
  }

  const preferred = options.preferredSlug?.trim().toLowerCase() || null;
  if (preferred) {
    const hostLabel = `${preferred}.${defaultParentHost}`;
    return {
      slug: preferred,
      hostLabel,
      siteUrl: `https://${hostLabel}/`,
      isPublished: Boolean(options.releases?.active_release_id),
    };
  }

  const fallback = options.fallbackTenantSlug?.trim().toLowerCase() || null;
  if (fallback) {
    const hostLabel = `${fallback}.${defaultParentHost}`;
    return {
      slug: fallback,
      hostLabel,
      siteUrl: `https://${hostLabel}/`,
      isPublished: Boolean(options.releases?.active_release_id),
    };
  }

  return {
    slug: null,
    hostLabel: null,
    siteUrl: null,
    isPublished: Boolean(options.releases?.active_release_id),
  };
}

export async function listProjectReleases(projectId: string): Promise<ProjectReleasesList> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(`${base}/api/projects/${encodeURIComponent(projectId)}/releases`, {
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const parsed = await parseJsonBody(response);
  if (response.status === 200 && parsed) {
    return parsed as unknown as ProjectReleasesList;
  }
  throwFromResponse(response, parsed, "Gagal memuatkan senarai release.");
}

export async function postPublicationRollback(
  projectId: string,
  releaseId: string,
): Promise<{ active_release_id: string; urls?: { site_url: string } }> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const response = await fetch(
    `${base}/api/projects/${encodeURIComponent(projectId)}/publication/rollback`,
    {
      method: "POST",
      headers: authRequestHeaders({
        Accept: "application/json",
        "Content-Type": "application/json",
      }),
      body: JSON.stringify({ release_id: releaseId }),
    },
  );
  const parsed = await parseJsonBody(response);
  if (response.status === 200 && parsed) {
    return parsed as unknown as { active_release_id: string; urls?: { site_url: string } };
  }
  throwFromResponse(response, parsed, "Gagal membuat rollback penerbitan.");
}

export function openPreviewHtmlInNewTab(html: string): void {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function previewStudioPath(generationId: string): string {
  return `/studio/preview?generation=${encodeURIComponent(generationId)}`;
}

export type SubdomainCheckResult = {
  slug: string;
  effective_slug?: string;
  available: boolean;
  reason: "available" | "taken" | "invalid_format" | "reserved";
  url?: string;
  message?: string;
};

export async function checkSubdomainAvailability(
  slug: string,
  options: { projectId?: string; signal?: AbortSignal } = {},
): Promise<SubdomainCheckResult> {
  const base = apiBase();
  if (!base) throw missingApiError();
  requireToken();

  const params = new URLSearchParams({ slug: slug.trim().toLowerCase() });
  if (options.projectId && options.projectId.trim().length > 0) {
    params.set("project_id", options.projectId.trim());
  }

  const response = await fetch(`${base}/api/subdomains/check?${params.toString()}`, {
    headers: authRequestHeaders({ Accept: "application/json" }),
    signal: options.signal,
  });
  const parsed = await parseJsonBody(response);
  if (response.status === 200 && parsed && typeof parsed.available === "boolean") {
    return parsed as unknown as SubdomainCheckResult;
  }
  throwFromResponse(response, parsed, "Gagal menyemak ketersediaan subdomain.");
}