import { authRequestHeaders, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type DomainDnsProvider = "cloudflare" | "registrar_dns";

export type DomainDnsInstruction = {
  type: "A" | "CNAME" | "TXT" | string;
  host: string;
  value: string;
  ttl: string;
  required: boolean;
  note: string;
};

export type DomainDnsCheckResult = {
  verified: boolean;
  matched_by: "a_record" | "cname" | "cloudflare_txt" | null;
  observed_a: string[];
  observed_cname: string[];
  observed_txt: string[];
  checked_at: string;
  message: string;
};

export type TenantCustomDomainRecord = {
  id: string;
  project_id: string;
  target_project_name: string;
  target_site_url: string | null;
  domain: string;
  is_apex: boolean;
  dns_provider: DomainDnsProvider;
  status: "pending_dns" | "active" | "error" | string;
  ssl_status: "pending" | "active" | "error" | string;
  verification_token: string;
  dns_instructions: DomainDnsInstruction[];
  last_dns_check: DomainDnsCheckResult | null;
  last_checked_at: string | null;
  verified_at: string | null;
  created_at: string | null;
};

export type DomainProjectItem = {
  project_id: string;
  display_name: string;
  latest_release_id: string | null;
  publication: {
    published: boolean;
    slug: string;
    parent_host: string;
    active_release_id: string | null;
    site_url: string;
  } | null;
};

export type DomainsOverviewResponse = {
  plan_code: string;
  limits: {
    max_subdomains: number;
    max_custom_domains: number;
  };
  parent_host: string;
  target_ip: string;
  target_cname: string;
  projects: DomainProjectItem[];
  custom_domains: TenantCustomDomainRecord[];
};

export type SubdomainAvailabilityResponse = {
  slug: string;
  effective_slug?: string;
  available: boolean;
  reason: "available" | "taken" | "reserved" | "invalid_format" | string;
  url?: string;
  message: string;
};

async function domainRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError("Konfigurasi API belum tersedia.", {}, 0);
  }
  const token = getBearerToken();
  if (!token) {
    throw new IdentityApiError("Sila log masuk semula.", {}, 401);
  }
  const response = await fetch(`${base}${path}`, {
    ...init,
    headers: authRequestHeaders({
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers as Record<string, string> | undefined),
    }),
  });
  const parsed = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok) {
    const msg =
      parsed && typeof parsed.message === "string"
        ? parsed.message
        : `Permintaan gagal (HTTP ${response.status}).`;
    throw new IdentityApiError(msg, {}, response.status);
  }
  return parsed as T;
}

export function fetchDomainsOverview(): Promise<DomainsOverviewResponse> {
  return domainRequest<DomainsOverviewResponse>("/api/domains/overview");
}

export function checkSubdomainAvailability(
  slug: string,
  projectId?: string,
): Promise<SubdomainAvailabilityResponse> {
  const qs = new URLSearchParams({ slug });
  if (projectId) qs.set("project_id", projectId);
  return domainRequest<SubdomainAvailabilityResponse>(`/api/subdomains/check?${qs.toString()}`);
}

export function updateProjectSubdomain(
  projectId: string,
  slug: string,
  releaseId: string,
): Promise<{
  published: boolean;
  slug: string;
  parent_host: string;
  active_release_id: string;
  urls: { site_url: string };
}> {
  return domainRequest(`/api/projects/${encodeURIComponent(projectId)}/publication`, {
    method: "PUT",
    body: JSON.stringify({ slug, release_id: releaseId }),
  });
}

export function createCustomDomain(payload: {
  domain: string;
  project_id: string;
  dns_provider: DomainDnsProvider;
}): Promise<{ domain: TenantCustomDomainRecord; message: string }> {
  return domainRequest("/api/domains/custom", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCustomDomain(
  id: string,
  payload: { project_id?: string; dns_provider?: DomainDnsProvider },
): Promise<{ domain: TenantCustomDomainRecord; message: string }> {
  return domainRequest(`/api/domains/custom/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function verifyCustomDomain(
  id: string,
): Promise<{ verified: boolean; message: string; domain: TenantCustomDomainRecord }> {
  return domainRequest(`/api/domains/custom/${encodeURIComponent(id)}/verify`, {
    method: "POST",
  });
}

export function deleteCustomDomain(id: string): Promise<{ deleted: boolean }> {
  return domainRequest(`/api/domains/custom/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
