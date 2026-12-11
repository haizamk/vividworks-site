const PENDING_RETURN_KEY = "vividworks.auth.returnTo";

export function sanitizeAuthReturnTo(path: string | null | undefined): string | null {
  if (!path || typeof path !== "string") return null;
  if (!path.startsWith("/")) return null;
  if (path.startsWith("//")) return null;
  if (path.includes("://")) return null;
  return path;
}

export function rememberAuthReturnTo(path: string): void {
  const safe = sanitizeAuthReturnTo(path);
  if (!safe || typeof window === "undefined") return;
  window.sessionStorage.setItem(PENDING_RETURN_KEY, safe);
}

export function consumeAuthReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  const value = window.sessionStorage.getItem(PENDING_RETURN_KEY);
  if (value) window.sessionStorage.removeItem(PENDING_RETURN_KEY);
  return sanitizeAuthReturnTo(value);
}

export function resolveLoginDestination(explicit?: string | null): string {
  return sanitizeAuthReturnTo(explicit) ?? consumeAuthReturnTo() ?? "/studio";
}