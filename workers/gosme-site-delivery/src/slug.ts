const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const MAX_SLUG_LENGTH = 63;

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