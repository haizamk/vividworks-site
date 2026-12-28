import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../src/index";
import type { Env } from "../src/types";
import { escapeHtml, isHtmlNavigationRequest, renderUnpublishedHtml } from "../src/unpublishedPage";

function makeEmptyEnv(): Env {
  const emptyKv = () =>
    ({
      async get() {
        return null;
      },
    }) as unknown as KVNamespace;

  const emptyR2 = () =>
    ({
      async get() {
        return null;
      },
    }) as unknown as R2Bucket;

  return {
    PARENT_HOST: "gosme.my",
    DELIVERY_MODE: "r2",
    STAGING_SLUG_PREFIX: "demo-",
    RELEASES: emptyR2(),
    RELEASES_STAGING: emptyR2(),
    SLUG_INDEX: emptyKv(),
    SLUG_INDEX_STAGING: emptyKv(),
  };
}

test("unpublished HTML navigation returns branded 404 HTML page", async () => {
  const res = await worker.fetch(
    new Request("https://freelance-khairul.gosme.my/", {
      headers: { Accept: "text/html,application/xhtml+xml" },
    }),
    makeEmptyEnv(),
  );

  assert.equal(res.status, 404);
  assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.equal(res.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow");

  const body = await res.text();
  assert.match(body, /Laman web ini belum diterbitkan/);
  assert.match(body, /freelance-khairul\.gosme\.my/);
  assert.match(body, /https:\/\/app\.gosme\.my\/studio/);
  assert.match(body, /https:\/\/gosme\.my/);
});

test("unpublished HEAD HTML navigation returns 404 HTML with empty body", async () => {
  const res = await worker.fetch(
    new Request("https://freelance-khairul.gosme.my/", {
      method: "HEAD",
      headers: { Accept: "text/html" },
    }),
    makeEmptyEnv(),
  );

  assert.equal(res.status, 404);
  assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.equal(await res.text(), "");
});

test("unpublished non-HTML Accept headers still return 404 JSON", async () => {
  const acceptValues: Array<string | null> = [null, "*/*", "application/json"];

  for (const accept of acceptValues) {
    const headers = new Headers();
    if (accept !== null) {
      headers.set("Accept", accept);
    }
    const res = await worker.fetch(
      new Request("https://freelance-khairul.gosme.my/", { headers }),
      makeEmptyEnv(),
    );

    assert.equal(res.status, 404);
    assert.equal(res.headers.get("Content-Type"), "application/json; charset=utf-8");
    const json = (await res.json()) as { message: string };
    assert.deepEqual(json, { message: "Laman belum diterbitkan." });
  }
});

test("unpublished non-HTML asset paths return 404 JSON even with Accept: text/html", async () => {
  for (const path of ["/manifest.json", "/assets/site.css"]) {
    const res = await worker.fetch(
      new Request(`https://freelance-khairul.gosme.my${path}`, {
        headers: { Accept: "text/html" },
      }),
      makeEmptyEnv(),
    );

    assert.equal(res.status, 404);
    assert.equal(res.headers.get("Content-Type"), "application/json; charset=utf-8");
    const json = (await res.json()) as { message: string };
    assert.deepEqual(json, { message: "Laman belum diterbitkan." });
  }
});

test("escapeHtml and renderUnpublishedHtml neutralize script tags", () => {
  assert.equal(escapeHtml(`<script>"x"&'y'</script>`), "&lt;script&gt;&quot;x&quot;&amp;&#39;y&#39;&lt;/script&gt;");

  const html = renderUnpublishedHtml("<script>alert(1)</script>.gosme.my", "gosme.my<x>");
  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;\.gosme\.my/);
  assert.match(html, /gosme\.my&lt;x&gt;/);

  assert.equal(
    isHtmlNavigationRequest(new Request("https://a.gosme.my/", { headers: { Accept: "text/html" } }), "pages/index.html"),
    true,
  );
  assert.equal(
    isHtmlNavigationRequest(new Request("https://a.gosme.my/manifest.json", { headers: { Accept: "text/html" } }), "manifest.json"),
    false,
  );
});
