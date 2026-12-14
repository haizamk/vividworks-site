import assert from "node:assert/strict";
import { test } from "node:test";
import { bodyHtmlForGrapesEditor } from "../src/lib/previewHtmlForEditor.ts";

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