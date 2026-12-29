import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeEditorHref } from "../src/lib/editorLinkUrl.ts";

test("allows empty string as valid unlink value", () => {
  assert.deepEqual(sanitizeEditorHref("   "), {
    valid: true,
    href: "",
    isExternal: false,
  });
});

test("allows https, http, mailto, tel, anchors, and relative html links", () => {
  assert.deepEqual(sanitizeEditorHref("https://wa.me/60182501435?text=Halo"), {
    valid: true,
    href: "https://wa.me/60182501435?text=Halo",
    isExternal: true,
  });
  assert.deepEqual(sanitizeEditorHref("http://example.com"), {
    valid: true,
    href: "http://example.com",
    isExternal: true,
  });
  assert.deepEqual(sanitizeEditorHref("mailto:info@gosme.my"), {
    valid: true,
    href: "mailto:info@gosme.my",
    isExternal: false,
  });
  assert.deepEqual(sanitizeEditorHref("tel:+60182501435"), {
    valid: true,
    href: "tel:+60182501435",
    isExternal: false,
  });
  assert.deepEqual(sanitizeEditorHref("#contact"), {
    valid: true,
    href: "#contact",
    isExternal: false,
  });
  assert.deepEqual(sanitizeEditorHref("/about"), {
    valid: true,
    href: "/about",
    isExternal: false,
  });
  assert.deepEqual(sanitizeEditorHref("about.html"), {
    valid: true,
    href: "about.html",
    isExternal: false,
  });
});

test("auto-prefixes https:// for bare domains like wa.me and www.gosme.my", () => {
  assert.deepEqual(sanitizeEditorHref("wa.me/60182501435"), {
    valid: true,
    href: "https://wa.me/60182501435",
    isExternal: true,
  });
  assert.deepEqual(sanitizeEditorHref("www.gosme.my/promo"), {
    valid: true,
    href: "https://www.gosme.my/promo",
    isExternal: true,
  });
});

test("rejects dangerous schemes and invalid formats", () => {
  for (const bad of [
    "javascript:alert(1)",
    "DATA:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "not a url",
  ]) {
    const res = sanitizeEditorHref(bad);
    assert.equal(res.valid, false, `Expected ${bad} to be rejected`);
    assert.ok(res.error);
  }
});
