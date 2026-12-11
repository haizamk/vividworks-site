import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase, type IdentityFieldErrors } from "./identityApi.ts";

export type ProjectCreatePayload = {
  display_name: string;
  selected_template_id: string;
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
};

export type ProjectRecord = {
  project_id: string;
  public_id: string;
  display_name: string;
  selected_template_id: string | null;
  latest_generation: GenerationSummary | null;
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
};

export type DesignGenerationResult = {
  received: boolean;
  applied?: boolean;
  delivery_classification?: string;
  generation_id?: string;
  request_id?: string;
  status?: string;
  attempt_status?: string;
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
  if (response.status === 201 && body) {
    return body as unknown as ProjectCreateResult;
  }
  throwFromResponse(response, body, "Gagal mencipta projek.");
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

export function isGenerationInProgress(status: string | undefined): boolean {
  if (!status) return true;
  const terminal = new Set(["completed", "failed", "expired", "rejected"]);
  return !terminal.has(status);
}

export function generationStatusLabel(
  summary: Partial<Pick<GenerationSummary, "status" | "attempt_status" | "has_sitespec">>,
): string {
  if (summary.has_sitespec) {
    return "SiteSpec tersedia pada pelayan (belum disunting dalam editor).";
  }
  if (summary.status === "invoking" || summary.status === "pending_invoke") {
    return "Penjanaan sedang diproses oleh pelayan staging.";
  }
  if (summary.status === "completed") {
    return "Penjanaan ditanda lengkap; SiteSpec belum tersedia.";
  }
  if (summary.status === "failed") {
    return "Penjanaan gagal pada pelayan.";
  }
  return `Status pelayan: ${summary.status}${summary.attempt_status ? ` (${summary.attempt_status})` : ""}`;
}