#!/usr/bin/env node
// pragma: allowlist secret
/** Run staff SPA Vitest (package name prefix `gosme-platform-`). */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const workspaceBase = process.cwd();

function resolveStaffSpaDir() {
  if (process.env.STAFF_SPA_DIR) {
    return path.resolve(workspaceBase, process.env.STAFF_SPA_DIR);
  }
  for (const name of fs.readdirSync(workspaceBase)) {
    const candidate = path.join(workspaceBase, name);
    if (!fs.statSync(candidate).isDirectory()) continue;
    const pkgPath = path.join(candidate, "package.json");
    if (!fs.existsSync(pkgPath)) continue;
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    if (typeof pkg.name === "string" && pkg.name.startsWith("gosme-platform-")) {
      return candidate;
    }
  }
  throw new Error("Staff SPA package not found (set STAFF_SPA_DIR)");
}

const staffSpaDir = resolveStaffSpaDir();
const vitestEntry = path.join(staffSpaDir, "node_modules", "vitest", "vitest.mjs");
if (!fs.existsSync(vitestEntry)) {
  const install = spawnSync("npm", ["ci"], {
    cwd: staffSpaDir,
    stdio: "inherit",
    shell: false,
  });
  if (install.status !== 0) {
    process.exit(install.status ?? 1);
  }
}
const result = spawnSync("npm", ["test", "--", "--run"], {
  cwd: staffSpaDir,
  stdio: "inherit",
  shell: false,
});

process.exit(result.status ?? 1);