import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type AiQuotaLedgerSummary = {
  bucket: string;
  period_key: string;
  used_count: number;
  reserved_count: number;
  quota_limit: number;
  remaining: number;
  resets_at: string | null;
};

export type AiPlanSummary = {
  code: string;
  name: string;
  max_websites: number;
  website_quota_mode: string;
  max_subdomains: number;
  image_quota_limit: number;
  image_quota_mode: string;
  ai_edit_daily_limit: number | null;
  ai_edit_monthly_limit: number | null;
  ai_edit_lifetime_limit: number | null;
};

export type GeneratedImageItem = {
  id: number;
  website_id: string | null;
  job_id: string;
  asset_id: string;
  storage_key: string;
  public_url: string;
  prompt_en: string;
  alt_text: string | null;
  aspect_ratio: string;
  mime_type: string;
  size_bytes: number;
  created_at: string | null;
};

export type AiRoutingQuotaResponse = {
  enabled: boolean;
  plan: AiPlanSummary;
  billing_cycle_end: string | null;
  ledgers: AiQuotaLedgerSummary[];
  generated_images: GeneratedImageItem[];
};

export type DispatchImagePayload = {
  idempotency_key: string;
  website_id: string;
  asset_id: string;
  prompt_en: string;
  aspect_ratio: "16:9" | "1:1" | "4:3" | "3:2";
};

export type DispatchImageResponse = {
  ok: boolean;
  job_id?: string;
  status?: string;
  quota_state?: string;
  reused?: boolean;
  error_code?: string;
  message?: string;
};

export type AiRoutingJobDetail = {
  id: string;
  capability: string;
  status: "queued" | "processing" | "succeeded" | "failed" | "timed_out" | string;
  quota_state: "reserved" | "committed" | "released" | string;
  final_model_used: string | null;
  used_fallback: boolean;
  total_cost_usd: string | number;
  error_code: string | null;
  error_message: string | null;
  generated_images?: GeneratedImageItem[];
};

function requireBase(): string {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError("API backend belum dikonfigurasi.", {}, 0);
  }
  return base;
}

function requireToken(): void {
  const token = getBearerToken();
  if (!token) {
    throw new IdentityApiError("Sesi log masuk telah tamat.", {}, 401);
  }
}

async function parseJsonOrThrow(response: Response): Promise<Record<string, unknown>> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (response.status === 401) {
    clearAuthSession();
    throw new IdentityApiError(
      String(body.message ?? "Sesi log masuk tidak sah. Sila log masuk semula."),
      {},
      401,
    );
  }
  if (!response.ok) {
    throw new IdentityApiError(
      String(body.message ?? `Permintaan gagal (${response.status}).`),
      {},
      response.status,
    );
  }
  return body;
}

export async function fetchAiRoutingQuota(): Promise<AiRoutingQuotaResponse> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/ai-routing/quota`, {
    method: "GET",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  return (await parseJsonOrThrow(response)) as unknown as AiRoutingQuotaResponse;
}

export async function dispatchAiImageGeneration(
  payload: DispatchImagePayload,
): Promise<DispatchImageResponse> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/ai-routing/images`, {
    method: "POST",
    headers: authRequestHeaders({
      Accept: "application/json",
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
  return (await parseJsonOrThrow(response)) as unknown as DispatchImageResponse;
}

export async function fetchAiRoutingJob(jobId: string): Promise<AiRoutingJobDetail> {
  const base = requireBase();
  requireToken();
  const response = await fetch(`${base}/api/ai-routing/jobs/${encodeURIComponent(jobId)}`, {
    method: "GET",
    headers: authRequestHeaders({ Accept: "application/json" }),
  });
  const parsed = await parseJsonOrThrow(response);
  return (parsed.data ?? parsed) as AiRoutingJobDetail;
}
