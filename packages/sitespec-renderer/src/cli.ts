#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { mkdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertSiteSpecV11 } from "./validate.js";
import { renderSiteToDirectory } from "./render/engine.js";
import type { ProjectContactProfile, RenderContext } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageDir = resolve(__dirname, "..");

function usage(): void {
  console.error(`Usage:
  sitespec-render --spec <sitespec.json> --profile <project-profile.json> --out <dir> [--media <media-map.json>]
  sitespec-render render-all-fixtures`);
  process.exit(1);
}

function loadJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "render-all-fixtures") {
    renderAllFixtures();
    return;
  }
  let specPath = "";
  let profilePath = "";
  let outDir = "";
  let mediaPath = "";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--spec") specPath = args[++i] ?? "";
    else if (args[i] === "--profile") profilePath = args[++i] ?? "";
    else if (args[i] === "--out") outDir = args[++i] ?? "";
    else if (args[i] === "--media") mediaPath = args[++i] ?? "";
  }
  if (!specPath || !profilePath || !outDir) {
    usage();
    return;
  }

  const spec = assertSiteSpecV11(loadJson(specPath));
  const project = loadJson(profilePath) as ProjectContactProfile;
  const media = mediaPath ? (loadJson(mediaPath) as Record<string, string>) : {};
  const ctx: RenderContext = { project, media };

  mkdirSync(outDir, { recursive: true });
  const result = renderSiteToDirectory(spec, ctx, outDir);
  console.log(JSON.stringify(result.manifest, null, 2));
}

function renderAllFixtures(): void {
  const fixturesDir = join(packageDir, "fixtures");
  const cases = [
    {
      name: "stg-e2e-1-sanitized",
      spec: "sitespec/stg-e2e-1-sanitized.json",
      profile: "profiles/stg-e2e-1-profile.json",
    },
    {
      name: "golden-minimal-clean",
      spec: "sitespec/golden-minimal-clean.json",
      profile: "profiles/complete-contact.json",
    },
    {
      name: "golden-food-restaurant-two-page",
      spec: "sitespec/golden-food-restaurant-two-page.json",
      profile: "profiles/partial-contact.json",
    },
  ];
  const demoOutputDir = join(packageDir, "output", "fixtures-demo");
  rmSync(demoOutputDir, { recursive: true, force: true });
  mkdirSync(demoOutputDir, { recursive: true });
  for (const c of cases) {
    const spec = assertSiteSpecV11(loadJson(join(fixturesDir, c.spec)));
    const project = loadJson(join(fixturesDir, c.profile)) as ProjectContactProfile;
    const dir = join(demoOutputDir, c.name);
    const { manifest } = renderSiteToDirectory(spec, { project, media: {} }, dir);
    console.log(`${c.name}: ${manifest.output_sha256}`);
  }
}

main();