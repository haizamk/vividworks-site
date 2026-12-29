import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { SYSTEM_RESERVED_SUBDOMAINS, isSystemReservedSubdomain } from "../src/slug";

test("Worker SYSTEM_RESERVED_SUBDOMAINS matches shared/reserved-subdomains.json (OD-05-02)", () => {
  const sharedPath = path.resolve(import.meta.dirname, "../../../shared/reserved-subdomains.json");
  const expected = JSON.parse(readFileSync(sharedPath, "utf8")) as string[];

  assert.equal(expected.length, 31);
  assert.deepEqual([...SYSTEM_RESERVED_SUBDOMAINS].sort(), [...expected].sort());

  for (const slug of ["account", "support", "status", "www", "m", "app", "api", "gosme", "db", "dialysis"]) {
    assert.equal(isSystemReservedSubdomain(slug), true, `Expected ${slug} to be reserved`);
  }

  for (const slug of ["kafe-farhan", "kedai-roti", "demo-spae2e-demo"]) {
    assert.equal(isSystemReservedSubdomain(slug), false, `Expected ${slug} to be allowed`);
  }
});
