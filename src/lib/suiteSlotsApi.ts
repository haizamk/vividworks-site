import { authRequestHeaders, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type SuiteSlotActiveSystem = {
  project_id: string;
  slug: string;
  site_url: string;
  template: string;
  module_label: string;
  updated_at: string | null;
};

export type SuiteSlotAddonRecord = {
  id: string;
  quantity: number;
  billing_cycle: "monthly" | "yearly" | "manual" | string;
  amount_myr: number;
  currency: string;
  status: string;
  payment_provider: string;
  starts_at: string | null;
  expires_at: string | null;
};

export type SuiteSlotsSummary = {
  plan_code: string;
  allowed: boolean;
  included_slots: number;
  addon_slots: number;
  total_slots: number;
  used_slots: number;
  available_slots: number;
  addon_pricing: {
    monthly_myr: number;
    yearly_myr: number;
    yearly_effective_monthly_myr: number;
    currency: string;
  };
  active_systems: SuiteSlotActiveSystem[];
  addons: SuiteSlotAddonRecord[];
};

async function suiteRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError("API tidak dikonfigurasi.", {}, 0);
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

export function fetchSuiteSlots(): Promise<SuiteSlotsSummary> {
  return suiteRequest<SuiteSlotsSummary>("/api/suite/slots");
}

export async function unpublishSuiteProject(projectId: string): Promise<void> {
  await suiteRequest<{ published: boolean }>(
    `/api/projects/${encodeURIComponent(projectId)}/publication/unpublish`,
    { method: "POST" },
  );
}
