import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../src/index";
import type { Env } from "../src/types";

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

test("app.gosme.my is rejected as a system subdomain without touching customer KV", async () => {
  const request = new Request("https://app.gosme.my/login", {
    method: "GET",
    headers: { Host: "app.gosme.my" },
  });
  const response = await worker.fetch(request, stubEnv());
  assert.equal(response.status, 404);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  const body = (await response.json()) as { message: string };
  assert.match(body.message, /Subdomain sistem/);
});