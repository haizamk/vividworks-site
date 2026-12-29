#!/usr/bin/env node
/**
 * Post-build SEO asset tailor (`dist/index.html`, `dist/robots.txt`, `dist/sitemap.xml`).
 *
 * Ensures each built container image serves accurate first-byte canonical tags, robots rules,
 * and sitemaps matching its deployed surface (`gosme_marketing` on gosme.my vs `gosme_studio` on app.gosme.my).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");

if (!fs.existsSync(distDir)) {
  process.exit(0);
}

const surface = (process.env.VITE_APP_SURFACE ?? "").trim().toLowerCase();
const defaultOrigin =
  surface === "gosme_studio"
    ? "https://app.gosme.my"
    : surface === "corporate"
      ? "https://vividworks.my"
      : "https://gosme.my";
const siteOrigin = (process.env.VITE_SITE_URL?.trim() || defaultOrigin).replace(/\/$/, "");
const isStudioSurface = surface === "gosme_studio" || siteOrigin === "https://app.gosme.my";

// 1. Tailor dist/index.html canonical & og:url / og:image + noindex on Studio surface
const indexHtmlPath = path.join(distDir, "index.html");
if (fs.existsSync(indexHtmlPath)) {
  let html = fs.readFileSync(indexHtmlPath, "utf8");
  html = html
    .replaceAll('href="https://gosme.my/"', `href="${siteOrigin}/"`)
    .replaceAll('content="https://gosme.my/"', `content="${siteOrigin}/"`)
    .replaceAll('content="https://gosme.my/og.svg"', `content="${siteOrigin}/og.svg"`);

  if (isStudioSurface && !html.includes('name="robots"')) {
    html = html.replace(
      '<meta name="viewport"',
      '<meta name="robots" content="noindex, nofollow" />\n    <meta name="viewport"',
    );
  }
  fs.writeFileSync(indexHtmlPath, html, "utf8");
}

// 2. Tailor dist/robots.txt & dist/sitemap.xml
const robotsPath = path.join(distDir, "robots.txt");
const sitemapPath = path.join(distDir, "sitemap.xml");

if (isStudioSurface) {
  fs.writeFileSync(
    robotsPath,
    "User-agent: *\nDisallow: /\n",
    "utf8",
  );
  if (fs.existsSync(sitemapPath)) {
    fs.rmSync(sitemapPath, { force: true });
  }
} else {
  const marketingRoutes = [
    "/",
    "/pricing",
    "/bandingkan-pelan",
    "/templates",
    "/how-it-works",
    "/faq",
    "/contact",
    "/privacy",
    "/terms",
  ];
  fs.writeFileSync(
    robotsPath,
    `User-agent: *\nAllow: /\nDisallow: /studio\nDisallow: /wizard\n\nSitemap: ${siteOrigin}/sitemap.xml\n`,
    "utf8",
  );
  const urlsXml = marketingRoutes
    .map((route) => `  <url><loc>${siteOrigin}${route}</loc></url>`)
    .join("\n");
  fs.writeFileSync(
    sitemapPath,
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`,
    "utf8",
  );
}

console.log(
  `[seo-assets] Tailored dist SEO assets for origin=${siteOrigin} surface=${surface || "default"} (noindex=${isStudioSurface}).`,
);
