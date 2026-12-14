import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../src/index.ts";
import type { Env } from "../src/types.ts";

function stubEnv(): Env {
  return {
    PARENT_HOST: "gosme.my",
    DELIVERY_MODE: "r2",
    RELEASES: {} as Env["RELEASES"],
    RELEASES_STAGING: {} as Env["RELEASES_STAGING"],
    SLUG_INDEX: {} as Env["SLUG_INDEX"],
    SLUG_INDEX_STAGING: {} as Env["SLUG_INDEX_STAGING"],
  };
}

test("www.gosme.my redirects to apex SaaS host", async () => {
  const request = new Request("https://www.gosme.my/pricing?x=1", {
    method: "GET",
    headers: { Host: "www.gosme.my" },
  });
  const response = await worker.fetch(request, stubEnv());
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("Location"), "https://gosme.my/pricing?x=1");
});