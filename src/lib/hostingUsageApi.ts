import { authRequestHeaders, clearAuthSession, getBearerToken } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export const MB = 1024 * 1024;
export const GB = 1024 * 1024 * 1024;

export type UsageThresholdLevel = "normal" | "high" | "warning" | "limit";

export type HostingPlanQuota = {
  planCode: "starter" | "grow" | "pro" | "elite";
  label: string;
  diskQuotaBytes: number | null;
  bandwidthQuotaBytes: number | null;
  diskLabel: string;
  bandwidthLabel: string;
  custom: boolean;
};

/**
 * Approved product quota reference table (GOSME Fasa D2 Section 4D).
 * NOTE: Used strictly as quota reference when backend entitlement fields are not yet deployed.
 * Never used to fabricate actual customer usage numbers.
 */
export const PLAN_QUOTA_REFERENCE: Record<HostingPlanQuota["planCode"], HostingPlanQuota> = {
  starter: {
    planCode: "starter",
    label: "Starter",
    diskQuotaBytes: 500 * MB,
    bandwidthQuotaBytes: 5 * GB,
    diskLabel: "500 MB",
    bandwidthLabel: "5 GB",
    custom: false,
  },
  grow: {
    planCode: "grow",
    label: "Grow",
    diskQuotaBytes: 2 * GB,
    bandwidthQuotaBytes: 50 * GB,
    diskLabel: "2 GB",
    bandwidthLabel: "50 GB",
    custom: false,
  },
  pro: {
    planCode: "pro",
    label: "Pro",
    diskQuotaBytes: 10 * GB,
    bandwidthQuotaBytes: 200 * GB,
    diskLabel: "10 GB",
    bandwidthLabel: "200 GB",
    custom: false,
  },
  elite: {
    planCode: "elite",
    label: "Elite / Agency",
    diskQuotaBytes: null,
    bandwidthQuotaBytes: null,
    diskLabel: "Custom",
    bandwidthLabel: "Custom",
    custom: true,
  },
};

export function resolvePlanQuota(planCode: string | null | undefined): HostingPlanQuota {
  const normalized = String(planCode ?? "starter").trim().toLowerCase();
  if (normalized === "grow") return PLAN_QUOTA_REFERENCE.grow;
  if (normalized === "pro" || normalized === "professional") return PLAN_QUOTA_REFERENCE.pro;
  if (normalized === "elite" || normalized === "agency" || normalized === "business") {
    return PLAN_QUOTA_REFERENCE.elite;
  }
  return PLAN_QUOTA_REFERENCE.starter;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  if (bytes >= GB) {
    const gb = bytes / GB;
    return `${gb % 1 === 0 ? gb.toFixed(0) : gb.toFixed(1)} GB`;
  }
  const mb = bytes / MB;
  if (mb < 1) {
    return `${mb.toFixed(2)} MB`;
  }
  return `${mb >= 100 || mb % 1 === 0 ? Math.round(mb) : mb.toFixed(1)} MB`;
}

export function computeUsageMetrics(
  usedBytes: number,
  quotaBytes: number | null,
): {
  percent: number;
  barPercent: number;
  remainingBytes: number | null;
  level: UsageThresholdLevel;
} {
  const safeUsed = Math.max(0, Number.isFinite(usedBytes) ? usedBytes : 0);
  if (quotaBytes === null || !Number.isFinite(quotaBytes) || quotaBytes <= 0) {
    return {
      percent: 0,
      barPercent: 0,
      remainingBytes: null,
      level: "normal",
    };
  }

  const rawPercent = (safeUsed / quotaBytes) * 100;
  const percent = Math.round(rawPercent);
  const barPercent = Math.min(100, Math.max(0, rawPercent));
  const remainingBytes = Math.max(0, quotaBytes - safeUsed);

  let level: UsageThresholdLevel = "normal";
  if (rawPercent >= 100) {
    level = "limit";
  } else if (rawPercent >= 90) {
    level = "warning";
  } else if (rawPercent >= 80) {
    level = "high";
  }

  return { percent, barPercent, remainingBytes, level };
}

export type HostingUsageHistoryRow = {
  period: string;
  disk_used_bytes: number | null;
  bandwidth_used_bytes: number | null;
};

export type HostingUsagePayload = {
  status: "available" | "unavailable";
  plan_code: string;
  disk: {
    available: boolean;
    used_bytes: number | null;
    quota_bytes: number | null;
    updated_at?: string | null;
    upload_blocked?: boolean;
  };
  bandwidth: {
    available: boolean;
    used_bytes: number | null;
    quota_bytes: number | null;
    period_label?: string | null;
    reset_at?: string | null;
  };
  history: HostingUsageHistoryRow[];
};

function missingApiError(): IdentityApiError {
  return new IdentityApiError(
    "Konfigurasi API belum disediakan. Hubungi sokongan jika masalah berterusan.",
    {},
    0,
  );
}

/**
 * Fetch real hosting usage from backend when available.
 * Returns { status: "unavailable", ... } strictly when backend returns 404 or 501
 * (endpoint not yet deployed). Never fabricates usage data.
 */
export async function fetchHostingUsage(planCodeFallback = "starter"): Promise<HostingUsagePayload> {
  const base = laravelIdentityApiBase();
  if (!base) throw missingApiError();

  const token = getBearerToken();
  if (!token) {
    clearAuthSession();
    throw new IdentityApiError("Sesi tamat. Sila log masuk semula.", {}, 401);
  }

  const response = await fetch(`${base}/api/tenant/hosting-usage`, {
    headers: authRequestHeaders({ Accept: "application/json" }),
  });

  if (response.status === 401) {
    clearAuthSession();
    throw new IdentityApiError("Sesi tamat. Sila log masuk semula.", {}, 401);
  }

  if (response.status === 404 || response.status === 501) {
    return {
      status: "unavailable",
      plan_code: planCodeFallback,
      disk: { available: false, used_bytes: null, quota_bytes: null, updated_at: null },
      bandwidth: { available: false, used_bytes: null, quota_bytes: null, period_label: null, reset_at: null },
      history: [],
    };
  }

  const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!response.ok || !body) {
    const msg =
      typeof body?.message === "string"
        ? body.message
        : "Gagal memuatkan maklumat penggunaan hosting.";
    throw new IdentityApiError(msg, {}, response.status);
  }

  return body as unknown as HostingUsagePayload;
}
