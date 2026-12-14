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

test("parseHtmlForGrapesEditor keeps inlined site CSS and body layout class", () => {
  if (typeof DOMParser === "undefined") {
    return;
  }
  const sample = `<!DOCTYPE html><html><head><style data-inlined-from="../assets/site.css">
.site-main{color:teal}
</style></head><body class="tpl-modern"><main><h1>Hi</h1></main></body></html>`;
  const parsed = parseHtmlForGrapesEditor(sample);
  assert.match(parsed.css, /color:teal/);
  assert.match(parsed.html, /data-gosme-body-wrap/);
  assert.match(parsed.html, /tpl-modern/);
  assert.match(parsed.html, /<h1>Hi<\/h1>/);
});

test("adaptSiteCssForGrapesCanvas maps body.layout selectors to grapes wrapper", () => {
  const css = "body.tpl-warm .section h2{color:color-mix(in srgb,var(--vw-primary) 80%,#0f172a)}";
  const out = adaptSiteCssForGrapesCanvas(css, "tpl-warm");
  assert.match(out, /\[data-gosme-body-wrap\] .section h2/);
  assert.doesNotMatch(out, /body\.tpl-warm/);
});