import { contentTypeForPath, mapRequestPath, r2KeyForRelease } from "./paths";
import { isSystemReservedSubdomain, kvSlugKey, slugFromHost } from "./slug";
import type { Env, SlugIndexEntry } from "./types";
import { isHtmlNavigationRequest, unpublishedHtmlResponse } from "./unpublishedPage";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const parentHost = env.PARENT_HOST || "gosme.my";
    const host = (request.headers.get("Host") ?? url.hostname).trim().toLowerCase().replace(/:\d+$/, "");
    if (host === `www.${parentHost.toLowerCase()}`) {
      const target = new URL(url.pathname + url.search, `https://${parentHost}`);
      return Response.redirect(target.toString(), 301);
    }

    const slug = slugFromHost(host, parentHost);
    if (slug === null) {
      return jsonError("Host bukan subdomain penerbitan.", 404);
    }

    if (isSystemReservedSubdomain(slug)) {
      return jsonError("Subdomain sistem tidak dilayan oleh penghantaran laman pelanggan.", 404);
    }

    let relative: string;
    try {
      relative = mapRequestPath(url.pathname);
    } catch {
      return jsonError("Laluan tidak sah.", 404);
    }

    const staging = isStagingSlug(slug, env);
    const releases = staging ? env.RELEASES_STAGING : env.RELEASES;
    const slugIndex = staging ? env.SLUG_INDEX_STAGING : env.SLUG_INDEX;

    const index = await resolveSlugIndex(slugIndex, parentHost, slug);
    if (index === null) {
      if (isHtmlNavigationRequest(request, relative)) {
        return unpublishedHtmlResponse(request, host, parentHost);
      }
      return jsonError("Laman belum diterbitkan.", 404);
    }

    const objectKey = r2KeyForRelease(index.release_id, relative);
    const object = await releases.get(objectKey);
    if (object === null) {
      return jsonError("Fail tidak dijumpai.", 404);
    }

    const headers = new Headers();
    headers.set("Content-Type", contentTypeForPath(relative));
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", cacheControlForPath(relative));
    headers.set("X-Vividworks-Release-Id", index.release_id);
    headers.set("X-Vividworks-Delivery-Env", staging ? "staging" : "production");
    let etag: string | null = null;
    if (index.output_sha256) {
      headers.set("X-Vividworks-Output-Sha256", index.output_sha256);
      etag = etagForPath(relative, index.output_sha256);
      headers.set("ETag", etag);
    }

    if (etag !== null && ifNoneMatchMatches(request.headers.get("If-None-Match"), etag)) {
      return new Response(null, { status: 304, headers });
    }

    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    return new Response(object.body, { status: 200, headers });
  },
};

const FINGERPRINTED_ASSET_PATTERN = /^assets\/.+[.-][a-f0-9]{8,64}\.[a-z0-9]+$/i;

export function isFingerprintedAssetPath(relativePath: string): boolean {
  return FINGERPRINTED_ASSET_PATTERN.test(relativePath);
}

export function cacheControlForPath(relativePath: string): string {
  if (isFingerprintedAssetPath(relativePath)) {
    return "public, max-age=31536000, immutable";
  }
  return "public, max-age=0, must-revalidate";
}

const ENTITY_TAG_PATTERN = /^(?:W\/)?"([^"]*)"$/;

export function etagForPath(relativePath: string, outputSha256: string): string {
  // RFC 9110 weak validator for HTML so Cloudflare edge HTML transforms can preserve ETag.
  if (relativePath.endsWith(".html")) {
    return `W/"${outputSha256}"`;
  }
  return `"${outputSha256}"`;
}

function parseOpaqueTag(tag: string): string | null {
  const match = ENTITY_TAG_PATTERN.exec(tag.trim());
  if (!match || match[1] === "") {
    return null;
  }
  return match[1];
}

export function ifNoneMatchMatches(headerValue: string | null, currentEtag: string): boolean {
  if (!headerValue) {
    return false;
  }
  const currentOpaque = parseOpaqueTag(currentEtag);
  if (currentOpaque === null) {
    return false;
  }
  return headerValue
    .split(",")
    .map((part) => part.trim())
    .some((candidate) => {
      if (candidate === "*") {
        return true;
      }
      const candidateOpaque = parseOpaqueTag(candidate);
      return candidateOpaque !== null && candidateOpaque === currentOpaque;
    });
}

function isStagingSlug(slug: string, env: Env): boolean {
  const prefix = env.STAGING_SLUG_PREFIX ?? "demo-";
  return prefix.length > 0 && slug.startsWith(prefix);
}

async function resolveSlugIndex(
  slugIndex: KVNamespace,
  parentHost: string,
  slug: string,
): Promise<SlugIndexEntry | null> {
  const raw = await slugIndex.get(kvSlugKey(parentHost, slug), "json");
  if (raw === null || typeof raw !== "object") {
    return null;
  }
  const entry = raw as SlugIndexEntry;
  if (typeof entry.release_id !== "string" || entry.release_id === "") {
    return null;
  }
  return entry;
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}