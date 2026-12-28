export type AppSurface = "gosme_marketing" | "gosme_studio" | "gosme_demo" | "corporate" | "full";

function readEnv(key: string): string {
  const viteVal = (import.meta.env as Record<string, unknown> | undefined)?.[key];
  if (typeof viteVal === "string" && viteVal.trim() !== "") {
    return viteVal.trim();
  }
  const nodeVal = (
    globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }
  ).process?.env?.[key]?.trim();
  return nodeVal ?? "";
}

export function currentHostname(): string {
  if (typeof window === "undefined" || !window.location?.hostname) return "";
  return window.location.hostname.trim().toLowerCase();
}

/**
 * Resolves which surface mode is active:
 *   1. Hostname `demo.gosme.my` always maps to `"gosme_demo"` (even inside the shared `gosme-studio` container).
 *   2. Explicit build/runtime env `VITE_APP_SURFACE` (`gosme_marketing` | `gosme_studio` | `gosme_demo` | `corporate` | `full`).
 *   3. Production hostname detection (`app.gosme.my` -> `gosme_studio`, `gosme.my` -> `gosme_marketing`).
 *   4. Default `"full"` for localhost / preview / staging (`app-staging.vividworks.my`) so all routes remain testable.
 */
export function resolveAppSurface(
  explicitSurface = readEnv("VITE_APP_SURFACE"),
  hostname = currentHostname(),
): AppSurface {
  const host = hostname.trim().toLowerCase();
  if (host === "demo.gosme.my") return "gosme_demo";

  const normalized = explicitSurface.trim().toLowerCase();
  if (
    normalized === "gosme_marketing" ||
    normalized === "gosme_studio" ||
    normalized === "gosme_demo" ||
    normalized === "corporate" ||
    normalized === "full"
  ) {
    return normalized;
  }

  if (host === "app.gosme.my") return "gosme_studio";
  if (host === "gosme.my" || host === "www.gosme.my") return "gosme_marketing";
  return "full";
}

export function gosmeMarketingBaseUrl(): string {
  return (readEnv("VITE_GOSME_MARKETING_URL") || "https://gosme.my").replace(/\/$/, "");
}

export function gosmeStudioBaseUrl(): string {
  return (readEnv("VITE_SAAS_APP_BASE_URL") || "https://app.gosme.my").replace(/\/$/, "");
}

export function gosmeDemoBaseUrl(): string {
  return (readEnv("VITE_GOSME_DEMO_URL") || "https://demo.gosme.my").replace(/\/$/, "");
}

export function buildExternalSurfaceUrl(
  targetBase: string,
  pathname: string,
  search = "",
  hash = "",
): string {
  const base = targetBase.trim().replace(/\/$/, "");
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const cleanSearch = search ? (search.startsWith("?") ? search : `?${search}`) : "";
  const cleanHash = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
  return `${base}${cleanPath}${cleanSearch}${cleanHash}`;
}
