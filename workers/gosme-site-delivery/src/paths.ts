export function mapPublicPath(publicPath: string): string {
  let path = publicPath.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  if (path === "") {
    return "pages/index.html";
  }
  if (path === "manifest.json") {
    return "manifest.json";
  }
  if (path.startsWith("pages/") || path.startsWith("assets/")) {
    return path;
  }
  if (path.endsWith(".html")) {
    return `pages/${path}`;
  }
  return `pages/${path}.html`;
}

export function mapRequestPath(pathname: string): string {
  if (pathname.includes("..")) {
    throw new Error("invalid_path");
  }
  return mapPublicPath(pathname);
}

export function contentTypeForPath(relativePath: string): string {
  if (relativePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (relativePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (relativePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (relativePath.endsWith(".json")) return "application/json; charset=utf-8";
  if (relativePath.endsWith(".svg")) return "image/svg+xml";
  if (relativePath.endsWith(".png")) return "image/png";
  if (relativePath.endsWith(".jpg") || relativePath.endsWith(".jpeg")) return "image/jpeg";
  if (relativePath.endsWith(".webp")) return "image/webp";
  if (relativePath.endsWith(".woff2")) return "font/woff2";
  return "application/octet-stream";
}

export function r2KeyForRelease(releaseId: string, relativePath: string): string {
  return `releases/${releaseId}/${relativePath}`;
}