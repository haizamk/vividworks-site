export function isGosmeApexHost(): boolean {
  if (typeof window === "undefined" || !window.location?.hostname) return false;
  return window.location.hostname.toLowerCase() === "gosme.my";
}

export function isGosmeStudioHost(): boolean {
  if (typeof window === "undefined" || !window.location?.hostname) return false;
  return window.location.hostname.toLowerCase() === "app.gosme.my";
}

/**
 * Hosts that persist Sanctum Bearer tokens in origin-isolated `localStorage` (OD-2 + app.gosme.my migration).
 * Never uses `.gosme.my` domain cookies so customer sites `{slug}.gosme.my` stay strictly isolated.
 */
export function isPersistentGosmeAuthHost(hostname?: string): boolean {
  const raw =
    typeof hostname === "string"
      ? hostname
      : typeof window !== "undefined" && window.location?.hostname
        ? window.location.hostname
        : "";
  const host = raw.trim().toLowerCase();
  return host === "app.gosme.my" || host === "gosme.my";
}
