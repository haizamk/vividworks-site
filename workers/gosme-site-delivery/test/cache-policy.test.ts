import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { cacheControlForPath, etagForPath, ifNoneMatchMatches, isFingerprintedAssetPath } from "../src/index";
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

test("OD-05-03 + Module 2E/2G: weak HTML ETag, strict RFC 9110 weak comparison, and fingerprinted-only immutable CSS", async () => {
  const rel1 = "rel-001";
  const sha1 = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const css1 = "assets/site.111111aaaaaa.css";
  const rel2 = "rel-002";
  const sha2 = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  const css2 = "assets/site.222222bbbbbb.css";

  assert.equal(isFingerprintedAssetPath(css1), true);
  assert.equal(isFingerprintedAssetPath("assets/site.css"), false);
  assert.equal(etagForPath("pages/index.html", sha1), `W/"${sha1}"`);
  assert.equal(etagForPath("manifest.json", sha1), `"${sha1}"`);
  assert.equal(etagForPath(css1, sha1), `"${sha1}"`);
  assert.equal(cacheControlForPath("pages/index.html"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath("manifest.json"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath("assets/site.css"), "public, max-age=0, must-revalidate");
  assert.equal(cacheControlForPath(css1), "public, max-age=31536000, immutable");

  // Unit checks for absent, malformed, non-matching, weak & strong If-None-Match
  assert.equal(ifNoneMatchMatches(null, `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches("", `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches("garbage", `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches(`"unclosed`, `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches(`w/"${sha1}"`, `W/"${sha1}"`), false); // RFC 9110 weak prefix is case-sensitive W/
  assert.equal(ifNoneMatchMatches(`""`, `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches(`W/"${sha2}"`, `W/"${sha1}"`), false);
  assert.equal(ifNoneMatchMatches(`W/"${sha1}"`, `W/"${sha1}"`), true);
  assert.equal(ifNoneMatchMatches(`"${sha1}"`, `W/"${sha1}"`), true);
  assert.equal(ifNoneMatchMatches(`"other", W/"${sha1}"`, `W/"${sha1}"`), true);

  const files = {
    [`releases/${rel1}/pages/index.html`]: `<link rel="stylesheet" href="../${css1}" /><h1>V1</h1>`,
    [`releases/${rel1}/manifest.json`]: JSON.stringify({ output_sha256: sha1, files: [{ path: css1 }] }),
    [`releases/${rel1}/${css1}`]: "body{color:green}",
    [`releases/${rel1}/assets/site.css`]: "body{color:legacy}",
    [`releases/${rel2}/pages/index.html`]: `<link rel="stylesheet" href="../${css2}" /><h1>V2</h1>`,
    [`releases/${rel2}/manifest.json`]: JSON.stringify({ output_sha256: sha2, files: [{ path: css2 }] }),
    [`releases/${rel2}/${css2}`]: "body{color:blue}",
  };

  const kvV1 = { "pub:gosme.my:demo-cache": { release_id: rel1, output_sha256: sha1, updated_at: "2026-12-24T00:00:00Z" } };
  const envV1 = makeEnv(kvV1, files);

  // 1) HTML emits weak ETag and must-revalidate
  const htmlRes = await worker.fetch(new Request("https://demo-cache.gosme.my/"), envV1);
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(htmlRes.headers.get("ETag"), `W/"${sha1}"`);
  assert.match(await htmlRes.text(), new RegExp(css1.replace(/\./g, "\\.")));

  // 2) Matching weak If-None-Match -> 304
  const weak304 = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `W/"${sha1}"` } }),
    envV1,
  );
  assert.equal(weak304.status, 304);
  assert.equal(weak304.headers.get("ETag"), `W/"${sha1}"`);
  assert.equal(await weak304.text(), "");

  // 3) Matching strong If-None-Match -> 304 (weak comparison for GET/HEAD)
  const strong304 = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV1,
  );
  assert.equal(strong304.status, 304);
  assert.equal(strong304.headers.get("ETag"), `W/"${sha1}"`);

  const headStrong304 = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { method: "HEAD", headers: { "If-None-Match": `"${sha1}"` } }),
    envV1,
  );
  assert.equal(headStrong304.status, 304);

  // 4) Non-matching & malformed validators -> 200
  const mismatchRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `W/"${sha2}"` } }),
    envV1,
  );
  assert.equal(mismatchRes.status, 200);

  const malformedRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `not-a-valid-etag` } }),
    envV1,
  );
  assert.equal(malformedRes.status, 200);

  // 5) Manifest retains strong ETag and 304 behavior
  const manifestRes = await worker.fetch(new Request("https://demo-cache.gosme.my/manifest.json"), envV1);
  assert.equal(manifestRes.status, 200);
  assert.equal(manifestRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");
  assert.equal(manifestRes.headers.get("ETag"), `"${sha1}"`);

  const manifest304 = await worker.fetch(
    new Request("https://demo-cache.gosme.my/manifest.json", { headers: { "If-None-Match": `"${sha1}"` } }),
    envV1,
  );
  assert.equal(manifest304.status, 304);
  assert.equal(manifest304.headers.get("ETag"), `"${sha1}"`);

  // 6) Fingerprinted CSS retains strong ETag and immutable cache policy
  const cssRes = await worker.fetch(new Request(`https://demo-cache.gosme.my/${css1}`), envV1);
  assert.equal(cssRes.status, 200);
  assert.equal(cssRes.headers.get("Cache-Control"), "public, max-age=31536000, immutable");
  assert.equal(cssRes.headers.get("ETag"), `"${sha1}"`);

  // 7) Unhashed legacy CSS stays must-revalidate
  const legacyCssRes = await worker.fetch(new Request("https://demo-cache.gosme.my/assets/site.css"), envV1);
  assert.equal(legacyCssRes.status, 200);
  assert.equal(legacyCssRes.headers.get("Cache-Control"), "public, max-age=0, must-revalidate");

  // 8) Updated HTML (V2) produces new weak ETag and 200 against V1 validator
  const kvV2 = { "pub:gosme.my:demo-cache": { release_id: rel2, output_sha256: sha2, updated_at: "2026-12-24T01:00:00Z" } };
  const envV2 = makeEnv(kvV2, files);
  const updateRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `W/"${sha1}"` } }),
    envV2,
  );
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.headers.get("ETag"), `W/"${sha2}"`);
  assert.match(await updateRes.text(), new RegExp(css2.replace(/\./g, "\\.")));

  // Rollback to V1 against V2 validator -> 200 with V1 weak ETag
  const rollbackRes = await worker.fetch(
    new Request("https://demo-cache.gosme.my/", { headers: { "If-None-Match": `W/"${sha2}"` } }),
    envV1,
  );
  assert.equal(rollbackRes.status, 200);
  assert.equal(rollbackRes.headers.get("ETag"), `W/"${sha1}"`);
});
