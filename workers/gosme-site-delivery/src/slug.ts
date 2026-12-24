import reservedSubdomains from "../../../shared/reserved-subdomains.json" with { type: "json" };

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const MAX_SLUG_LENGTH = 63;

/**
 * Authoritative system subdomains loaded from `shared/reserved-subdomains.json` (OD-05-02).
 * Defense-in-depth alongside DNS-only records and Cloudflare Worker Route Exclusions (`app.gosme.my/* -> None`).
 * Note: `www.gosme.my` is redirected 301 to apex before this check in `src/index.ts`.
 */
export const SYSTEM_RESERVED_SUBDOMAINS = new Set<string>(
  reservedSubdomains.map((slug) => slug.trim().toLowerCase()),
);

export function isSystemReservedSubdomain(slug: string): boolean {
  return SYSTEM_RESERVED_SUBDOMAINS.has(slug.trim().toLowerCase());
}

export function slugFromHost(hostHeader: string, parentHost: string): string | null {
  let host = hostHeader.trim().toLowerCase();
  const colon = host.indexOf(":");
  if (colon !== -1) {
    host = host.slice(0, colon);
  }

  const suffix = `.${parentHost.toLowerCase()}`;
  if (!host.endsWith(suffix)) {
    return null;
  }

  const slug = host.slice(0, -suffix.length);
  if (slug === "" || slug.includes(".")) {
    return null;
  }

  return isValidSlug(slug) ? slug : null;
}

export function isValidSlug(slug: string): boolean {
  return slug.length >= 1 && slug.length <= MAX_SLUG_LENGTH && SLUG_PATTERN.test(slug);
}

export function kvSlugKey(parentHost: string, slug: string): string {
  return `pub:${parentHost.toLowerCase()}:${slug}`;
}
