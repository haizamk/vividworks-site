import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adaptSiteCssForGrapesCanvas,
  bodyHtmlForGrapesEditor,
  parseHtmlForGrapesEditor,
} from "../src/lib/previewHtmlForEditor.ts";

test("bodyHtmlForGrapesEditor returns trimmed string when DOMParser is unavailable", () => {
  const saved = globalThis.DOMParser;
  // @ts-expect-error test fallback
  delete globalThis.DOMParser;
  try {
    assert.equal(bodyHtmlForGrapesEditor("  <p>contoh</p>  "), "<p>contoh</p>");
  } finally {
    globalThis.DOMParser = saved;
  }
});

test("parseHtmlForGrapesEditor keeps inlined site CSS, body layout class and Google Font URLs", () => {
  if (typeof DOMParser === "undefined") {
    return;
  }
  const sample = `<!DOCTYPE html><html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&display=swap" /><style data-inlined-from="../assets/site.css">
:root{--ss-forest:#0F3828}
.site-main{color:teal}
</style></head><body class="tpl-modern"><main><h1>Hi</h1></main></body></html>`;
  const parsed = parseHtmlForGrapesEditor(sample);
  assert.match(parsed.css, /color:teal/);
  assert.match(parsed.css, /\[data-gosme-body-wrap\]/);
  assert.equal(parsed.fontUrls.length, 1);
  assert.match(parsed.fontUrls[0], /fonts\.googleapis\.com/);
  assert.match(parsed.html, /data-gosme-body-wrap/);
  assert.match(parsed.html, /tpl-modern/);
  assert.match(parsed.html, /<h1>Hi<\/h1>/);
});

test("adaptSiteCssForGrapesCanvas maps body.layout and :root custom properties to grapes wrapper", () => {
  const css = "@import url('https://fonts.googleapis.com/css2?family=Playfair+Display&display=swap');\n:root,body.tpl-warm{--ss-forest:#0F3828}\nbody.tpl-warm .section h2{color:color-mix(in srgb,var(--vw-primary) 80%,#0f172a)}";
  const out = adaptSiteCssForGrapesCanvas(css, "tpl-warm");
  assert.match(out, /@import url\('https:\/\/fonts\.googleapis\.com/);
  assert.match(out, /\[data-gosme-body-wrap\]/);
  assert.match(out, /\[data-gosme-body-wrap\] .section h2/);
  assert.doesNotMatch(out, /body\.tpl-warm/);
});

test("adaptSiteCssForGrapesCanvas does not duplicate [data-gosme-body-wrap] after :root", () => {
  const css = ":root,body.tpl-sajian-signature{--ss-forest:#0F3828;--ss-gold-btn:#9A7A2E;}";
  const out = adaptSiteCssForGrapesCanvas(css, "tpl-sajian-signature");
  assert.equal(out, ":root,[data-gosme-body-wrap]{--ss-forest:#0F3828;--ss-gold-btn:#9A7A2E;}");
  assert.doesNotMatch(out, /\[data-gosme-body-wrap\]\s*,\s*\[data-gosme-body-wrap\]/);
});