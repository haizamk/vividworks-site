import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../src/index";
import type { Env } from "../src/types";

function makeEnv(
  kvEntries: Record<string, { release_id: string; output_sha256: string; updated_at: string }>,
  r2Files: Record<string, string>,
): Env {
  const makeKv = () =>
    ({
      async get(key: string, type?: string) {
        const val = kvEntries[key];
        if (!val) return null;
        return type === "json" ? val : JSON.stringify(val);
      },
    }) as unknown as KVNamespace;

  const makeR2 = () =>
    ({
      async get(key: string) {
        if (!(key in r2Files)) return null;
        return { body: r2Files[key] } as unknown as R2ObjectBody;
      },
    }) as unknown as R2Bucket;

  return {
    PARENT_HOST: "gosme.my",
    DELIVERY_MODE: "r2",
    STAGING_SLUG_PREFIX: "demo-",
    RELEASES: makeR2(),
    RELEASES_STAGING: makeR2(),
    SLUG_INDEX: makeKv(),
    SLUG_INDEX_STAGING: makeKv(),
  };
}

test("OD-05-03 cache policy: HTML & manifest revalidate with ETag; hashed assets stay immutable", async () => {
  const rel1 = "rel-001";
  const sha1 = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const rel2 = "rel-002";
  const sha2 = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

  const files = {
    [`releases/${rel1}/pages/index.html`]: "<h1>V1</h1>",
    [`releases/${rel1}/manifest.json`]: JSON.stringify({ output_sha256: sha1 }),
    [`releases/${rel1}/assets/site.css`]: "body{color:green}",
    [`releases/${rel2}/pages/index.html`]: "<h1>V2</h1>",
    [`releases/${rel2}/manifest.json`]: JSON.stringify({ output_sha256: sha2 }),
    [`releases/${rel2}/assets/site.css`]: "body{color:blue}",
  };

  // 1) Initial publish: HTML -> max-age=0, must-revalidate + ETag
  const kvV1 = { "pub:gosme.my:demo-cache": { release_id: rel1, output_sha256: sha1, updated_at: "2026-12-24T00:00:00Z" } };
  const envV1 = makeEnv(kvV1, files);

  const htmlRes = await worker.fetch(new Request("https://demo-cache.gosme.my/"), envV1);
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(htmlRes.headers.get("ETag"), `"${sha1}"`);
  assert.equal(await htmlRes.text(), "<h1>V1</h1>");

  // 2) manifest.json -> max-age=0, must-revalidate + ETag
  const manifestRes = await worker.fetch(new Request("https://demo-cache.gosme.my/manifest.json"), envV1);
  assert.equal(manifestRes.status, 200);
  assert.equal(manifestRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(manifestRes.headers.get("ETag"), `"${sha1}"`);

  // 3) Hashed static asset -> immutable
  const cssRes = await worker.fetch(new Request("https://demo-cache.gosme.my/assets/site.css"), envV1);
  assert.equal(cssRes.status, 200);
  assert.equal(cssRes.headers.get("Cache-Control"), "public, max-age=31536000, immutable");

  // 4) Browser revalidation with matching ETag -> 304 Not Modified
  const revalRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV1,
  );
  assert.equal(revalRes.status, 304);
  assert.equal(revalRes.headers.get("ETag"), `"${sha1}"`);
  assert.equal(revalRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(await revalRes.text(), "");

  // 5) Content update (V2) with old If-None-Match -> 200 with new ETag & body
  const kvV2 = { "pub:gosme.my:demo-cache": { release_id: rel2, output_sha256: sha2, updated_at: "2026-12-24T01:00:00Z" } };
  const envV2 = makeEnv(kvV2, files);
  const updateRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV2,
  );
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.headers.get("ETag"), `"${sha2}"`);
  assert.equal(await updateRes.text(), "<h1>V2</h1>");

  // 6) Rollback (back to V1) with V2 If-None-Match -> 200 with rolled-back ETag & body
  const rollbackRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha2}"` } }),
    envV1,
  );
  assert.equal(rollbackRes.status, 200);
  assert.equal(rollbackRes.headers.get("ETag"), `"${sha1}"`);
  assert.equal(await rollbackRes.text(), "<h1>V1</h1>");
});
