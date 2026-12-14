import { authRequestHeaders, getBearerToken } from "./authSession.ts";
import { normalizeIdentityEmailInput } from "./identityEmailInput.ts";

export type ResetPasswordPayload = {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export type ResetPasswordFieldErrors = Partial<
  Record<"email" | "password" | "password_confirmation", string[]>
>;

export type ForgotPasswordFieldErrors = Partial<Record<"email", string[]>>;

export type IdentityFieldErrors = Partial<Record<string, string[]>>;

export class IdentityApiError extends Error {
  readonly fieldErrors: IdentityFieldErrors;
  readonly httpStatus: number;

  constructor(message: string, fieldErrors: IdentityFieldErrors = {}, httpStatus = 400) {
    super(message);
    this.name = "IdentityApiError";
    this.fieldErrors = fieldErrors;
    this.httpStatus = httpStatus;
  }
}

export function normalizeIdentityEmail(email: string): string {
  return normalizeIdentityEmailInput(email);
}

export function laravelIdentityApiBase(): string {
  const fromVite = import.meta.env?.VITE_LARAVEL_API_URL?.trim() ?? "";
  const nodeEnv = (
    globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.VITE_LARAVEL_API_URL?.trim();
  const raw = fromVite || nodeEnv || "";
  return raw.replace(/\/$/, "");
}

function missingIdentityApiError(): IdentityApiError {
  return new IdentityApiError(
    "Konfigurasi API identiti belum disediakan. Hubungi sokongan jika masalah berterusan.",
    {},
    0,
  );
}

async function parseJsonBody(response: Response): Promise<{
  message?: string;
  errors?: IdentityFieldErrors;
} | null> {
  return (await response.json().catch(() => null)) as {
    message?: string;
    errors?: IdentityFieldErrors;
  } | null;
}

function throwFromResponse(
  response: Response,
  body: { message?: string; errors?: IdentityFieldErrors } | null,
  fallback: string,
): never {
  const fieldErrors = body?.errors ?? {};
  const firstFieldMessage = Object.values(fieldErrors)
    .flat()
    .find((entry) => typeof entry === "string" && entry.length > 0);

  throw new IdentityApiError(
    body?.message ?? firstFieldMessage ?? fallback,
    fieldErrors,
    response.status,
  );
}

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export async function postRegister(payload: RegisterPayload): Promise<{ message: string; user_id: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      ...payload,
      email: normalizeIdentityEmail(payload.email),
    }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    const data = body as { message?: string; user_id?: string } | null;
    return {
      message: data?.message ?? "Pendaftaran berjaya. Sila sahkan e-mel anda.",
      user_id: data?.user_id ?? "",
    };
  }

  throwFromResponse(response, body, "Pendaftaran gagal. Sila semak maklumat dan cuba lagi.");
}

export type LoginPayload = {
  email: string;
  password: string;
  device_name?: string;
};

export type LoginResult = {
  token: string;
  email_verified: boolean;
};

export async function postLogin(payload: LoginPayload): Promise<LoginResult> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      email: normalizeIdentityEmail(payload.email),
      password: payload.password,
      device_name: payload.device_name ?? "app-staging",
    }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    const token = (body as { token?: string } | null)?.token;
    if (!token) {
      throw new IdentityApiError("Respons log masuk tidak lengkap.", {}, 502);
    }
    return {
      token,
      email_verified: Boolean((body as { email_verified?: boolean } | null)?.email_verified),
    };
  }

  throwFromResponse(response, body, "Log masuk gagal. Sila cuba lagi.");
}

export async function postLogout(): Promise<{ message: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const token = getBearerToken();
  if (!token) {
    return { message: "Log keluar berjaya." };
  }

  const response = await fetch(`${base}/api/logout`, {
    method: "POST",
    headers: authRequestHeaders({ "Content-Type": "application/json" }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    return { message: body?.message ?? "Log keluar berjaya." };
  }

  throwFromResponse(response, body, "Log keluar gagal.");
}

export async function postResendVerification(): Promise<{ message: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/email/verification-notification`, {
    method: "POST",
    headers: authRequestHeaders({ "Content-Type": "application/json" }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    return { message: body?.message ?? "Pautan pengesahan dihantar semula." };
  }

  throwFromResponse(response, body, "Gagal menghantar semula pautan pengesahan.");
}

export type TenantProfile = {
  onboarded: boolean;
  tenant_id?: string;
  slug?: string;
  plan_code?: string;
  publish_parent_host?: string;
  default_site_url?: string;
  message?: string;
};

export async function fetchTenantProfile(): Promise<TenantProfile> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/tenant`, {
    headers: authRequestHeaders(),
  });

  const body = (await parseJsonBody(response)) as TenantProfile | null;

  if (response.status === 404 && body?.onboarded === false) {
    return body;
  }

  if (response.ok && body) {
    return body;
  }

  throwFromResponse(response, body, "Gagal memuatkan profil tenant.");
}

export async function postOnboarding(bearerToken?: string): Promise<{ message: string; tenant_id?: string; slug?: string; plan_code?: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const token = bearerToken?.trim() || getBearerToken();
  if (!token) {
    throw new IdentityApiError("Sesi autentikasi diperlukan untuk onboarding.", {}, 401);
  }

  const response = await fetch(`${base}/api/onboarding`, {
    method: "POST",
    headers: {
      ...authRequestHeaders({ "Content-Type": "application/json" }),
      Authorization: `Bearer ${token}`,
    },
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    const parsed = body as { message?: string; tenant_id?: string; slug?: string; plan_code?: string } | null;
    return {
      message: parsed?.message ?? "Onboarding berjaya.",
      tenant_id: parsed?.tenant_id,
      slug: parsed?.slug,
      plan_code: parsed?.plan_code,
    };
  }

  throwFromResponse(response, body, "Onboarding gagal.");
}

export async function postForgotPassword(email: string): Promise<{ message: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email: normalizeIdentityEmail(email) }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    return {
      message:
        body?.message ?? "Jika e-mel ini berdaftar, pautan set semula kata laluan akan dihantar.",
    };
  }

  throwFromResponse(response, body, "Gagal menghantar permintaan. Sila cuba lagi.");
}

export async function postResetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw missingIdentityApiError();
  }

  const response = await fetch(`${base}/api/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      ...payload,
      email: normalizeIdentityEmail(payload.email),
    }),
  });

  const body = await parseJsonBody(response);

  if (response.ok) {
    return { message: body?.message ?? "Kata laluan berjaya dikemas kini." };
  }

  throwFromResponse(response, body, "Gagal menetapkan semula kata laluan. Sila cuba lagi.");
}