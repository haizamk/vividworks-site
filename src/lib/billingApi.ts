import { authRequestHeaders } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type GrowMonthlyConsent = {
  plan_code: string;
  interval_unit: string;
  interval_count: number;
  amount: string;
  currency: string;
  sandbox_test_only: boolean;
  consent_text_version: string;
  consent_text: string;
};

export type GrowMonthlyCheckoutResult = {
  session_id: string;
  status: string;
  approve_url: string | null;
  plan_code: string;
  amount: string;
  currency: string;
};

async function parseJsonBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function billingApiBase(): string {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError(
      "Konfigurasi API bil belum disediakan.",
      {},
      0,
    );
  }
  return base;
}

export async function fetchGrowMonthlyConsent(billingCycle: string = "monthly"): Promise<GrowMonthlyConsent> {
  const qs = encodeURIComponent(billingCycle);
  const response = await fetch(`${billingApiBase()}/api/billing/grow-monthly/consent?billing_cycle=${qs}`, {
    headers: authRequestHeaders(),
  });
  const body = (await parseJsonBody(response)) as GrowMonthlyConsent | { message?: string } | null;

  if (response.ok && body && "consent_text" in body) {
    return body;
  }

  throw new IdentityApiError(
    (body && "message" in body && body.message) || "Gagal memuatkan maklumat persetujuan.",
    {},
    response.status,
  );
}

export async function startGrowMonthlyCheckout(
  recurringConsent: boolean,
  billingCycle: string = "monthly",
  promoCode?: string,
): Promise<GrowMonthlyCheckoutResult> {
  const response = await fetch(`${billingApiBase()}/api/billing/grow-monthly/checkout`, {
    method: "POST",
    headers: {
      ...authRequestHeaders(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      recurring_consent: recurringConsent,
      billing_cycle: billingCycle,
      ...(promoCode?.trim() ? { promo_code: promoCode.trim().toUpperCase() } : {}),
    }),
  });
  const body = (await parseJsonBody(response)) as GrowMonthlyCheckoutResult | { message?: string } | null;

  if (response.ok && body && "session_id" in body) {
    return body;
  }

  throw new IdentityApiError(
    (body && "message" in body && body.message) || "Gagal memulakan checkout.",
    {},
    response.status,
  );
}