import { authRequestHeaders } from "./authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "./identityApi.ts";

export type BillingPlanKey = "grow" | "pro";

export type GrowMonthlyConsent = {
  plan_code: string;
  billing_cycle?: string;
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

export type PayPalCaptureOrderResult = {
  ok: boolean;
  kind?: string;
  plan_code: string;
  quantity?: number;
  status: string;
  ends_at: string | null;
  suite_slots?: import("./suiteSlotsApi.ts").SuiteSlotsSummary;
};

export type SuiteSlotConsent = {
  plan_code: string;
  billing_cycle: "monthly" | "yearly";
  quantity: number;
  interval_unit: string;
  interval_count: number;
  unit_amount: string;
  amount: string;
  currency: string;
  sandbox_test_only: boolean;
  consent_text_version: string;
  consent_text: string;
};

export type SuiteSlotCheckoutResult = {
  session_id: string;
  status: string;
  approve_url: string | null;
  plan_code: string;
  billing_cycle: "monthly" | "yearly";
  quantity: number;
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

export async function fetchPlanConsent(
  planCode: BillingPlanKey,
  billingCycle: string = "monthly",
): Promise<GrowMonthlyConsent> {
  const qs = encodeURIComponent(billingCycle);
  const endpoint = planCode === "pro" ? "pro-monthly" : "grow-monthly";
  const response = await fetch(`${billingApiBase()}/api/billing/${endpoint}/consent?billing_cycle=${qs}`, {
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

export async function startPlanCheckout(
  planCode: BillingPlanKey,
  recurringConsent: boolean,
  billingCycle: string = "monthly",
  promoCode?: string,
): Promise<GrowMonthlyCheckoutResult> {
  const endpoint = planCode === "pro" ? "pro-monthly" : "grow-monthly";
  const response = await fetch(`${billingApiBase()}/api/billing/${endpoint}/checkout`, {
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

export async function capturePayPalOrder(orderId: string): Promise<PayPalCaptureOrderResult> {
  const response = await fetch(`${billingApiBase()}/api/billing/paypal/capture-order`, {
    method: "POST",
    headers: {
      ...authRequestHeaders(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ order_id: orderId }),
  });
  const body = (await parseJsonBody(response)) as PayPalCaptureOrderResult | { message?: string } | null;

  if (response.ok && body && "ok" in body && body.ok) {
    return body;
  }

  throw new IdentityApiError(
    (body && "message" in body && body.message) || "Gagal mengesahkan pembayaran PayPal.",
    {},
    response.status,
  );
}

export async function fetchGrowMonthlyConsent(billingCycle: string = "monthly"): Promise<GrowMonthlyConsent> {
  return fetchPlanConsent("grow", billingCycle);
}

export async function startGrowMonthlyCheckout(
  recurringConsent: boolean,
  billingCycle: string = "monthly",
  promoCode?: string,
): Promise<GrowMonthlyCheckoutResult> {
  return startPlanCheckout("grow", recurringConsent, billingCycle, promoCode);
}

export async function fetchSuiteSlotConsent(
  billingCycle: "monthly" | "yearly",
  quantity: number = 1,
): Promise<SuiteSlotConsent> {
  const qs = `billing_cycle=${encodeURIComponent(billingCycle)}&quantity=${encodeURIComponent(String(quantity))}`;
  const response = await fetch(`${billingApiBase()}/api/billing/suite-slot/consent?${qs}`, {
    headers: authRequestHeaders(),
  });
  const body = (await parseJsonBody(response)) as SuiteSlotConsent | { message?: string } | null;

  if (response.ok && body && "consent_text" in body) {
    return body;
  }

  throw new IdentityApiError(
    (body && "message" in body && body.message) || "Gagal memuatkan maklumat persetujuan add-on.",
    {},
    response.status,
  );
}

export async function startSuiteSlotCheckout(
  billingCycle: "monthly" | "yearly",
  quantity: number,
  recurringConsent: boolean,
): Promise<SuiteSlotCheckoutResult> {
  const response = await fetch(`${billingApiBase()}/api/billing/suite-slot/checkout`, {
    method: "POST",
    headers: {
      ...authRequestHeaders(),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      billing_cycle: billingCycle,
      quantity,
      recurring_consent: recurringConsent,
    }),
  });
  const body = (await parseJsonBody(response)) as SuiteSlotCheckoutResult | { message?: string } | null;

  if (response.ok && body && "session_id" in body) {
    return body;
  }

  throw new IdentityApiError(
    (body && "message" in body && body.message) || "Gagal memulakan checkout add-on Slot Sistem Aktif.",
    {},
    response.status,
  );
}
