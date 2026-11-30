export type ResetPasswordPayload = {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
};

export type ResetPasswordFieldErrors = Partial<
  Record<"email" | "password" | "password_confirmation", string[]>
>;

export class IdentityApiError extends Error {
  readonly fieldErrors: ResetPasswordFieldErrors;

  constructor(message: string, fieldErrors: ResetPasswordFieldErrors = {}) {
    super(message);
    this.name = "IdentityApiError";
    this.fieldErrors = fieldErrors;
  }
}

export function laravelIdentityApiBase(): string {
  const raw = import.meta.env.VITE_LARAVEL_API_URL?.trim() ?? "";
  return raw.replace(/\/$/, "");
}

export async function postResetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
  const base = laravelIdentityApiBase();
  if (!base) {
    throw new IdentityApiError(
      "Konfigurasi API identiti belum disediakan. Hubungi sokongan jika masalah berterusan.",
    );
  }

  const response = await fetch(`${base}/api/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const body = (await response.json().catch(() => null)) as {
    message?: string;
    errors?: ResetPasswordFieldErrors;
  } | null;

  if (response.ok) {
    return { message: body?.message ?? "Kata laluan berjaya dikemas kini." };
  }

  const fieldErrors = body?.errors ?? {};
  const firstFieldMessage = Object.values(fieldErrors)
    .flat()
    .find((entry) => typeof entry === "string" && entry.length > 0);

  throw new IdentityApiError(
    body?.message ?? firstFieldMessage ?? "Gagal menetapkan semula kata laluan. Sila cuba lagi.",
    fieldErrors,
  );
}