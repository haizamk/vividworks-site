import { isPersistentGosmeAuthHost } from "./gosmeApex.ts";
import { clearAllProjectSessionState } from "./projectSession.ts";
import { clearAllWizardMediaBlobs } from "./wizardMediaStore.ts";

export type AuthSession = {
  token: string;
  email: string;
  emailVerified: boolean;
};

const STORAGE_KEY = "vividworks.auth.session";
const WIZARD_DRAFT_KEY = "vividworks.wizard.draft.v1";

function clearUserScopedWorkspaceState(): void {
  clearAllProjectSessionState();
  try {
    if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") {
      window.localStorage.removeItem(WIZARD_DRAFT_KEY);
    }
  } catch {
    /* ignore */
  }
  void clearAllWizardMediaBlobs();
}

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.sessionStorage !== "undefined";
}

/** GOSME Studio (app.gosme.my, plus legacy gosme.my cleanup): persist token across tabs/refreshes in origin-scoped localStorage. */
function authPersistenceStorage(): Storage | null {
  if (!canUseStorage()) return null;
  try {
    if (isPersistentGosmeAuthHost() && typeof window.localStorage !== "undefined") {
      return window.localStorage;
    }
  } catch {
    return window.sessionStorage;
  }
  return window.sessionStorage;
}

export function getAuthSession(): AuthSession | null {
  const store = authPersistenceStorage();
  if (!store) return null;
  let raw = store.getItem(STORAGE_KEY);
  if (!raw && store === window.localStorage && canUseStorage()) {
    raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      store.setItem(STORAGE_KEY, raw);
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }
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

function notifyAuthSessionChange(): void {
  if (typeof window === "undefined") return;
  if (typeof window.dispatchEvent !== "function") return;
  window.dispatchEvent(new Event("vividworks:auth-session"));
}

export function setAuthSession(session: AuthSession): void {
  const store = authPersistenceStorage();
  if (!store) return;
  const previousEmail = getAuthSession()?.email?.trim().toLowerCase() ?? null;
  const nextEmail = session.email.trim().toLowerCase();
  if (previousEmail !== null && previousEmail !== nextEmail) {
    clearUserScopedWorkspaceState();
  }
  store.setItem(STORAGE_KEY, JSON.stringify(session));
  if (store === window.localStorage && canUseStorage()) {
    window.sessionStorage.removeItem(STORAGE_KEY);
  }
  notifyAuthSessionChange();
}

export function clearAuthSession(): void {
  if (!canUseStorage()) return;
  window.sessionStorage.removeItem(STORAGE_KEY);
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  clearUserScopedWorkspaceState();
  notifyAuthSessionChange();
}

export function subscribeAuthSession(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener("vividworks:auth-session", onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("vividworks:auth-session", onChange);
  };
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