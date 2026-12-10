import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveContactRef } from "../dist/contact/resolver.js";

test("complete whatsapp normalises wa.me link", () => {
  const r = resolveContactRef("primary_whatsapp", {
    project_id: "p1",
    display_name: "X",
    primary_whatsapp: "+60 12-345 6789",
  });
  assert.equal(r.status, "ok");
  assert.equal(r.href, "https://wa.me/60123456789");
});

test("missing whatsapp is deterministic fallback", () => {
  const a = resolveContactRef("primary_whatsapp", {
    project_id: "p1",
    display_name: "X",
    primary_whatsapp: null,
  });
  const b = resolveContactRef("primary_whatsapp", {
    project_id: "p1",
    display_name: "X",
  });
  assert.equal(a.status, "missing");
  assert.equal(b.status, "missing");
  assert.equal(a.message, b.message);
});

test("email requires @", () => {
  const r = resolveContactRef("primary_email", {
    project_id: "p1",
    display_name: "X",
    primary_email: "not-an-email",
  });
  assert.equal(r.status, "missing");
});