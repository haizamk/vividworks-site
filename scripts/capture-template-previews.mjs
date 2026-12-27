#!/usr/bin/env node
/**
 * Deterministic preview capture helper for GOSME templates (P0.7).
 * Renders a SiteSpec fixture via `packages/sitespec-renderer` into a local temp dir
 * ready for headless Chromium/Playwright screenshot capture (1440x900 desktop & 390x844 mobile).
 *
 * Usage:
 *   node scripts/capture-template-previews.mjs --spec <spec.json> --profile <profile.json> [--media <media.json>] --out <dir>
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cliPath = path.join(rootDir, "packages", "sitespec-renderer", "dist", "cli.js");

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--spec" || key === "--profile" || key === "--media" || key === "--out") {
      args[key.slice(2)] = argv[++i] ?? "";
    }
  }
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.spec || !args.profile || !args.out) {
  console.error("Usage: node scripts/capture-template-previews.mjs --spec <spec.json> --profile <profile.json> [--media <media.json>] --out <dir>");
  process.exit(1);
}

if (!fs.existsSync(cliPath)) {
  console.error(`Renderer CLI not built at ${cliPath}. Run \`npm --prefix packages/sitespec-renderer run build\` first.`);
  process.exit(1);
}

const cliArgs = [cliPath, "--spec", path.resolve(args.spec), "--profile", path.resolve(args.profile), "--out", path.resolve(args.out)];
if (args.media) {
  cliArgs.push("--media", path.resolve(args.media));
}

const out = execFileSync(process.execPath, cliArgs, { encoding: "utf8" });
const manifest = JSON.parse(out);

console.log(
  JSON.stringify(
    {
      ok: true,
      template_id: manifest.template_id,
      output_dir: path.resolve(args.out),
      entry_html: path.resolve(args.out, "pages", "index.html"),
      output_sha256: manifest.output_sha256,
      sitespec_sha256: manifest.sitespec_sha256,
      recommended_viewports: [
        { name: "desktop", width: 1440, height: 900 },
        { name: "tablet", width: 768, height: 1024 },
        { name: "mobile", width: 390, height: 844 },
      ],
    },
    null,
    2,
  ),
);
