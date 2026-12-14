/** Prefer <body> for GrapesJS components; fall back to full document string. */
export function bodyHtmlForGrapesEditor(fullHtml: string): string {
  const trimmed = fullHtml.trim();
  if (!trimmed || typeof DOMParser === "undefined") {
    return trimmed;
  }
  try {
    const doc = new DOMParser().parseFromString(trimmed, "text/html");
    const body = doc.body?.innerHTML?.trim();
    if (body && body.length > 0) {
      return body;
    }
  } catch {
    /* use full string */
  }
  return trimmed;
}