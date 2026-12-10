import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSiteSpecV11 } from "../dist/validate.js";
import { minimalSiteSpec } from "./helpers.js";

test("rejects unsupported schema version", () => {
  const spec = minimalSiteSpec("minimal-clean");
  spec.schema_version = "2.0";
  assert.throws(() => assertSiteSpecV11(spec), /Unsupported schema_version/);
});