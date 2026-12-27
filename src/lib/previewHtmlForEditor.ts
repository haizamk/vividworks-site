export type GrapesEditorDocument = {
  html: string;
  css: string;
  bodyClass: string;
  fontUrls: string[];
};

function collectStyleText(doc: Document): string {
  return [...doc.querySelectorAll("style")]
    .map((el) => el.textContent?.trim() ?? "")
    .filter((chunk) => chunk.length > 0)
    .join("\n\n");
}

function collectFontStylesheetUrls(doc: Document): string[] {
  const urls: string[] = [];
  for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
    const href = link.getAttribute("href")?.trim();
    if (!href) continue;
    if (/^https?:\/\/fonts\.googleapis\.com\//i.test(href)) {
      if (!urls.includes(href)) urls.push(href);
    }
  }
  return urls;
}

/**
 * Adapt site-renderer CSS for the GrapesJS canvas wrapper `[data-gosme-body-wrap]`.
 * Preserves `@import` rules, `@media` queries, and CSS custom properties (`:root`, `html`, `body.<layoutClass>`).
 */
export function adaptSiteCssForGrapesCanvas(css: string, bodyClass: string): string {
  if (!css.trim()) {
    return css;
  }
  let out = css;
  if (bodyClass.trim()) {
    const escaped = bodyClass.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`body\\.${escaped}`, "g"), "[data-gosme-body-wrap]");
  }
  // Map :root custom properties onto the GrapesJS wrapper as well so tokens survive editor scoping.
  out = out.replace(
    /(^|[},;\s]):root(?=\s*[{,])/gm,
    (match, prefix: string, offset: number, source: string) => {
      const rest = source.slice(offset + match.length);
      const braceIdx = rest.indexOf("{");
      const selectorTail = braceIdx >= 0 ? rest.slice(0, braceIdx) : "";
      if (selectorTail.includes("[data-gosme-body-wrap]")) {
        return `${prefix}:root`;
      }
      return `${prefix}:root, [data-gosme-body-wrap]`;
    },
  );
  return out;
}

/**
 * Split self-contained preview HTML into GrapesJS body components + site CSS + Google Font URLs.
 * Inlined <style> from fetchSelfContainedPreviewHtml lives in <head>; Grapes setComponents()
 * alone drops that, which is why the canvas looked unstyled vs /studio/preview.
 */
export function parseHtmlForGrapesEditor(fullHtml: string): GrapesEditorDocument {
  const trimmed = fullHtml.trim();
  if (!trimmed || typeof DOMParser === "undefined") {
    return { html: trimmed, css: "", bodyClass: "", fontUrls: [] };
  }
  try {
    const doc = new DOMParser().parseFromString(trimmed, "text/html");
    const css = collectStyleText(doc);
    const fontUrls = collectFontStylesheetUrls(doc);
    const bodyClass = doc.body?.getAttribute("class")?.trim() ?? "";
    const inner = doc.body?.innerHTML?.trim();
    if (!inner) {
      return { html: trimmed, css, bodyClass, fontUrls };
    }
    const html = bodyClass ? `<div class="${bodyClass}" data-gosme-body-wrap="1">${inner}</div>` : inner;
    return { html, css: adaptSiteCssForGrapesCanvas(css, bodyClass), bodyClass, fontUrls };
  } catch {
    return { html: trimmed, css: "", bodyClass: "", fontUrls: [] };
  }
}

/** Prefer <body> for GrapesJS components; fall back to full document string. */
export function bodyHtmlForGrapesEditor(fullHtml: string): string {
  return parseHtmlForGrapesEditor(fullHtml).html;
}
