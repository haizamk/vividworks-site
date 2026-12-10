export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Allow only same-site paths and fragment ids already validated at generation time. */
export function escapeHref(href: string): string {
  const trimmed = href.trim();
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) {
    return escapeHtml(trimmed);
  }
  throw new Error(`Unsupported CTA href (expected #fragment or /slug): ${href}`);
}