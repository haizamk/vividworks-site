// pragma: allowlist secret
export const PLATFORM_STAFF_SESSION_KEY = "gosme.platform.staff.session";

export type PlatformStaffSession = {
  token: string;
};

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage;
}

export function readSession(): PlatformStaffSession | null {
  try {
    const raw = storage()?.getItem(PLATFORM_STAFF_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlatformStaffSession;
    if (typeof parsed.token !== "string" || parsed.token === "") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: PlatformStaffSession): void {
  storage()?.setItem(PLATFORM_STAFF_SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  storage()?.removeItem(PLATFORM_STAFF_SESSION_KEY);
}