import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { cacheControlForPath, isFingerprintedAssetPath } from "../src/index";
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

test("OD-05-03 + Module 2E: only fingerprinted assets receive immutable Cache-Control", async () => {
  const rel1 = "rel-001";
  const sha1 = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const css1 = "assets/site.111111aaaaaa.css";
  const rel2 = "rel-002";
  const sha2 = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  const css2 = "assets/site.222222bbbbbb.css";

  assert.equal(isFingerprintedAssetPath(css1), true);
  assert.equal(isFingerprintedAssetPath("assets/site.css"), false);
  assert.equal(cacheControlForPath("pages/index.html"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath("manifest.json"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath("assets/site.css"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath(css1), "public, max-age=31536000, immutable");

  const files = {
    [`releases/${rel1}/pages/index.html`]: `<link rel="stylesheet" href="../${css1}" /><h1>V1</h1>`,
    [`releases/${rel1}/manifest.json`]: JSON.stringify({ output_sha256: sha1, files: [{ path: css1 }] }),
    [`releases/${rel1}/${css1}`]: "body{color:green}",
    [`releases/${rel1}/assets/site.css`]: "body{color:legacy}",
    [`releases/${rel2}/pages/index.html`]: `<link rel="stylesheet" href="../${css2}" /><h1>V2</h1>`,
    [`releases/${rel2}/manifest.json`]: JSON.stringify({ output_sha256: sha2, files: [{ path: css2 }] }),
    [`releases/${rel2}/${css2}`]: "body{color:blue}",
  };

  // 1) Initial publish: HTML -> must-revalidate + ETag, fingerprinted CSS -> immutable
  const kvV1 = { "pub:gosme.my:demo-cache": { release_id: rel1, output_sha256: sha1, updated_at: "2026-12-24T00:00:00Z" } };
  const envV1 = makeEnv(kvV1, files);

  const htmlRes = await worker.fetch(new Request("https://demo-cache.gosme.my/"), envV1);
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(htmlRes.headers.get("ETag"), `"${sha1}"`);
  assert.match(await htmlRes.text(), new RegExp(css1.replace(/\./g, "\\.")));

  // 2) manifest.json -> max-age=0, must-revalidate + ETag
  const manifestRes = await worker.fetch(new Request("https://demo-cache.gosme.my/manifest.json"), envV1);
  assert.equal(manifestRes.status, 200);
  assert.equal(manifestRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(manifestRes.headers.get("ETag"), `"${sha1}"`);

  // 3) Fingerprinted CSS -> immutable
  const cssRes = await worker.fetch(new Request(`https://demo-cache.gosme.my/${css1}`), envV1);
  assert.equal(cssRes.status, 200);
  assert.equal(cssRes.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(await cssRes.text(), "body{color:green}");

  // 4) Unhashed legacy asset -> must-revalidate (NEVER immutable)
  const legacyCssRes = await worker.fetch(new Request("https://demo-cache.gosme.my/assets/site.css"), envV1);
  assert.equal(legacyCssRes.status, 200);
  assert.equal(legacyCssRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");

  // 5) Browser revalidation with matching ETag -> 304 Not Modified
  const revalRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV1,
  );
  assert.equal(revalRes.status, 304);
  assert.equal(revalRes.headers.get("ETag"), `"${sha1}"`);
  assert.equal(revalRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(await revalRes.text(), "");

  // 6) Republish V2: HTML links to css2, css2 returns 200 immutable, old css1 returns 404 under V2
  const kvV2 = { "pub:gosme.my:demo-cache": { release_id: rel2, output_sha256: sha2, updated_at: "2026-12-24T01:00:00Z" } };
  const envV2 = makeEnv(kvV2, files);
  const updateRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV2,
  );
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.headers.get("ETag"), `"${sha2}"`);
  assert.match(await updateRes.text(), new RegExp(css2.replace(/\./g, "\\.")));

  const css2Res = await worker.fetch(new Request(`https://demo-cache.gosme.my/${css2}`), envV2);
  assert.equal(css2Res.status, 200);
  assert.equal(css2Res.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(await css2Res.text(), "body{color:blue}");

  const oldCssUnderV2 = await worker.fetch(new Request(`https://demo-cache.gosme.my/${css1}`), envV2);
  assert.equal(oldCssUnderV2.status, 404);

  // 7) Rollback to V1: HTML links back to css1, css1 returns 200 immutable, css2 returns 404
  const rollbackRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha2}"` } }),
    envV1,
  );
  assert.equal(rollbackRes.status, 200);
  assert.equal(rollbackRes.headers.get("ETag"), `"${sha1}"`);
  assert.match(await rollbackRes.text(), new RegExp(css1.replace(/\./g, "\\.")));
  assert.equal((await worker.fetch(new Request(`https://demo-cache.gosme.my/${css2}`), envV1)).status, 404);
});
