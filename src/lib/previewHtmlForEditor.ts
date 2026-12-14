export type GrapesEditorDocument = {
  html: string;
  css: string;
  bodyClass: string;
};

function collectStyleText(doc: Document): string {
  return [...doc.querySelectorAll("style")]
    .map((el) => el.textContent?.trim() ?? "")
    .filter((chunk) => chunk.length > 0)
    .join("\n\n");
}

/** Site renderer targets `body.layoutClass`; Grapes content lives in [data-gosme-body-wrap]. */
export function adaptSiteCssForGrapesCanvas(css: string, bodyClass: string): string {
  if (!css.trim() || !bodyClass.trim()) {
    return css;
  }
  const escaped = bodyClass.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return css.replace(new RegExp(`body\\.${escaped}`, "g"), "[data-gosme-body-wrap]");
}

/**
 * Split self-contained preview HTML into GrapesJS body components + site CSS.
 * Inlined <style> from fetchSelfContainedPreviewHtml lives in <head>; Grapes setComponents()
 * alone drops that, which is why the canvas looked unstyled vs /studio/preview.
 */
export function parseHtmlForGrapesEditor(fullHtml: string): GrapesEditorDocument {
  const trimmed = fullHtml.trim();
  if (!trimmed || typeof DOMParser === "undefined") {
    return { html: trimmed, css: "", bodyClass: "" };
  }
  try {
    const doc = new DOMParser().parseFromString(trimmed, "text/html");
    const css = collectStyleText(doc);
    const bodyClass = doc.body?.getAttribute("class")?.trim() ?? "";
    const inner = doc.body?.innerHTML?.trim();
    if (!inner) {
      return { html: trimmed, css, bodyClass };
    }
    const html = bodyClass ? `<div class="${bodyClass}" data-gosme-body-wrap="1">${inner}</div>` : inner;
    return { html, css: adaptSiteCssForGrapesCanvas(css, bodyClass), bodyClass };
  } catch {
    return { html: trimmed, css: "", bodyClass: "" };
  }
}

/** Prefer <body> for GrapesJS components; fall back to full document string. */
export function bodyHtmlForGrapesEditor(fullHtml: string): string {
  return parseHtmlForGrapesEditor(fullHtml).html;
}