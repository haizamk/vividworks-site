export type AuthSession = {
  token: string;
  email: string;
  emailVerified: boolean;
};

const STORAGE_KEY = "vividworks.auth.session";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

export function getAuthSession(): AuthSession | null {
  if (!canUseStorage()) return null;
  const raw = window.sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthSession;
    if (typeof parsed.token !== "string" || parsed.token.length === 0) return null;
    if (typeof parsed.email !== "string") return null;
    if (typeof parsed.emailVerified !== "boolean") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setAuthSession(session: AuthSession): void {
  if (!canUseStorage()) return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearAuthSession(): void {
  if (!canUseStorage()) return;
  window.sessionStorage.removeItem(STORAGE_KEY);
}

export function getBearerToken(): string | null {
  return getAuthSession()?.token ?? null;
}

export function authRequestHeaders(extra: Record<string, string> = {}): HeadersInit {
  const token = getBearerToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...extra,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}