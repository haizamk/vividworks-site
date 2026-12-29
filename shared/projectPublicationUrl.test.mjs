import assert from "node:assert/strict";
import test from "node:test";
import { resolveProjectPublicationUrl } from "../src/lib/projectApi.ts";

test("prefers authoritative per-project publication over stale tenant slug", () => {
  const result = resolveProjectPublicationUrl({
    project: {
      publication: {
        published: true,
        slug: "pasarsegar",
        parent_host: "gosme.my",
        active_release_id: "rel-123",
        site_url: "https://pasarsegar.gosme.my/",
      },
    },
    fallbackTenantSlug: "khairul",
    fallbackParentHost: "gosme.my",
  });

  assert.equal(result.slug, "pasarsegar");
  assert.equal(result.hostLabel, "pasarsegar.gosme.my");
  assert.equal(result.siteUrl, "https://pasarsegar.gosme.my/");
  assert.equal(result.isPublished, true);
});

test("uses preferredSlug for an unpublished draft", () => {
  const result = resolveProjectPublicationUrl({
    project: { publication: null },
    preferredSlug: "kedaibaru",
    fallbackTenantSlug: null,
    fallbackParentHost: "gosme.my",
  });

  assert.equal(result.slug, "kedaibaru");
  assert.equal(result.hostLabel, "kedaibaru.gosme.my");
  assert.equal(result.siteUrl, "https://kedaibaru.gosme.my/");
  assert.equal(result.isPublished, false);
});

test("returns null instead of leaking deleted site tenant slug when unpublished with no fallback", () => {
  const result = resolveProjectPublicationUrl({
    project: { publication: null },
    preferredSlug: null,
    fallbackTenantSlug: null,
    fallbackParentHost: "gosme.my",
  });

  assert.equal(result.slug, null);
  assert.equal(result.hostLabel, null);
  assert.equal(result.siteUrl, null);
  assert.equal(result.isPublished, false);
});

test("resolves multiple projects independently with distinct subdomains", () => {
  const siteA = resolveProjectPublicationUrl({
    project: {
      publication: {
        published: true,
        slug: "kedai-a",
        parent_host: "gosme.my",
        active_release_id: "rel-a",
        site_url: "https://kedai-a.gosme.my/",
      },
    },
    fallbackTenantSlug: "owner-account",
  });
  const siteB = resolveProjectPublicationUrl({
    project: {
      publication: {
        published: true,
        slug: "kedai-b",
        parent_host: "gosme.my",
        active_release_id: "rel-b",
        site_url: "https://kedai-b.gosme.my/",
      },
    },
    fallbackTenantSlug: "owner-account",
  });

  assert.equal(siteA.hostLabel, "kedai-a.gosme.my");
  assert.equal(siteB.hostLabel, "kedai-b.gosme.my");
});
