import { contentTypeForPath, mapRequestPath, r2KeyForRelease } from "./paths";
import { kvSlugKey, slugFromHost } from "./slug";
import type { Env, SlugIndexEntry } from "./types";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const parentHost = env.PARENT_HOST || "gosme.my";
    const slug = slugFromHost(request.headers.get("Host") ?? url.hostname, parentHost);
    if (slug === null) {
      return jsonError("Host bukan subdomain penerbitan.", 404);
    }

    let relative: string;
    try {
      relative = mapRequestPath(url.pathname);
    } catch {
      return jsonError("Laluan tidak sah.", 404);
    }

    const index = await resolveSlugIndex(env, parentHost, slug);
    if (index === null) {
      return jsonError("Laman belum diterbitkan.", 404);
    }

    const objectKey = r2KeyForRelease(index.release_id, relative);
    const object = await env.RELEASES.get(objectKey);
    if (object === null) {
      return jsonError("Fail tidak dijumpai.", 404);
    }

    const headers = new Headers();
    headers.set("Content-Type", contentTypeForPath(relative));
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("X-Vividworks-Release-Id", index.release_id);
    if (index.output_sha256) {
      headers.set("X-Vividworks-Output-Sha256", index.output_sha256);
    }

    if (request.method === "HEAD") {
      return new Response(null, { status: 200, headers });
    }

    return new Response(object.body, { status: 200, headers });
  },
};

async function resolveSlugIndex(env: Env, parentHost: string, slug: string): Promise<SlugIndexEntry | null> {
  const raw = await env.SLUG_INDEX.get(kvSlugKey(parentHost, slug), "json");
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
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}