#!/usr/bin/env node
/**
 * Safe, backup-first synchronizer to upgrade n8n W1 (`fg1kGKB6ciYADxu9` — VividAI - Design Agent)
 * from a static 6-template list to a 100% Dynamic Payload-Driven Template Architecture (20 -> 50+ templates).
 *
 * Security & Governance Rules:
 *   - NEVER logs, echoes, or writes N8N_API_KEY or credential secrets.
 *   - Strictly locked to workflow ID `fg1kGKB6ciYADxu9` (W1). Refuses W2 (`sdbCW1olkS0QeMFf`) or other IDs.
 *   - Always saves a full timestamped JSON backup to `/tmp/n8n-w1-backup-...json` before `--apply`.
 *
 * Usage:
 *   N8N_API_KEY=... node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --inspect
 *   N8N_API_KEY=... node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --dry-run
 *   N8N_API_KEY=... node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --apply
 *   N8N_API_KEY=... node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --rollback /tmp/n8n-w1-backup-....json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const W1_WORKFLOW_ID = "fg1kGKB6ciYADxu9";
export const FORBIDDEN_W2_ID = "sdbCW1olkS0QeMFf";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const registryPath = path.join(rootDir, "shared", "template-registry.json");

export function loadRegistryTemplates() {
  const raw = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  return raw.templates;
}

const LEGACY_SIX_IDS = [
  "minimal-clean",
  "premium-luxury",
  "modern-commerce",
  "corporate-pro",
  "food-restaurant",
  "creative-tech",
];

const MARKER_BEGIN = "/* === BEGIN GOSME DYNAMIC TEMPLATE REGISTRY (AUTO-SYNCED) === */";
const MARKER_END = "/* === END GOSME DYNAMIC TEMPLATE REGISTRY (AUTO-SYNCED) === */";

/**
 * Builds the self-contained dynamic helper JS injected into W1 Code nodes that reference templates.
 * Works for 20 templates today and 50+ future templates sent in `body.active_templates` & `body.template_profiles`
 * WITHOUT needing another n8n edit!
 */
export function buildDynamicTemplateHelperBlock(templates = loadRegistryTemplates()) {
  const defaultIds = templates.map((t) => t.id);
  const defaultProfiles = Object.fromEntries(
    templates.map((t) => [
      t.id,
      {
        id: t.id,
        name: t.name,
        category: t.category,
        business_category: t.businessCategorySlug,
        default_primary_color: t.ai.defaultPrimaryColor,
        default_font_token: t.ai.defaultFontToken,
        style_hint: t.ai.styleHint,
      },
    ]),
  );

  return `${MARKER_BEGIN}
const GOSME_FALLBACK_TEMPLATES = ${JSON.stringify(defaultIds)};
const GOSME_FALLBACK_PROFILES = ${JSON.stringify(defaultProfiles)};
function gosmeResolveActiveTemplates(payload) {
  const incoming = payload && Array.isArray(payload.active_templates) ? payload.active_templates : null;
  if (incoming && incoming.length > 0 && incoming.length <= 200) {
    const valid = incoming.filter((id) => typeof id === "string" && /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/.test(id));
    if (valid.length === incoming.length) return valid;
  }
  return GOSME_FALLBACK_TEMPLATES;
}
function gosmeResolveTemplateProfile(templateId, payload) {
  const dynamicProfiles = (payload && typeof payload.template_profiles === "object" && payload.template_profiles) || {};
  if (templateId && dynamicProfiles[templateId]) return dynamicProfiles[templateId];
  if (templateId && GOSME_FALLBACK_PROFILES[templateId]) return GOSME_FALLBACK_PROFILES[templateId];
  return null;
}
${MARKER_END}`;
}

/**
 * Pure function that patches a single n8n Code node's `jsCode` if it contains legacy 6-template literals
 * or an earlier `GOSME DYNAMIC TEMPLATE REGISTRY` block.
 */
export function patchW1CodeString(jsCode, templates = loadRegistryTemplates()) {
  if (typeof jsCode !== "string" || jsCode.trim() === "") {
    return { changed: false, jsCode, reason: "empty" };
  }

  const helperBlock = buildDynamicTemplateHelperBlock(templates);

  // Case 1: Already has our marker block -> refresh it idempotently with latest fallback registry
  if (jsCode.includes(MARKER_BEGIN) && jsCode.includes(MARKER_END)) {
    const startIdx = jsCode.indexOf(MARKER_BEGIN);
    const endIdx = jsCode.indexOf(MARKER_END) + MARKER_END.length;
    const updated = `${jsCode.slice(0, startIdx)}${helperBlock}${jsCode.slice(endIdx)}`;
    return {
      changed: updated !== jsCode,
      jsCode: updated,
      reason: updated !== jsCode ? "refreshed-marker-block" : "already-up-to-date",
    };
  }

  // Case 2: Detect any node referencing the legacy 6 template IDs (array literal or template switch/map)
  const mentionsAllSix = LEGACY_SIX_IDS.every((id) => jsCode.includes(id));
  const arrayLiteralRegex =
    /\[\s*['"]minimal-clean['"]\s*,\s*['"]premium-luxury['"]\s*,\s*['"]modern-commerce['"]\s*,\s*['"]corporate-pro['"]\s*,\s*['"]food-restaurant['"]\s*,\s*['"]creative-tech['"]\s*,?\s*\]/g;

  if (!mentionsAllSix && !arrayLiteralRegex.test(jsCode)) {
    return { changed: false, jsCode, reason: "no-legacy-template-list" };
  }

  let patched = jsCode.replace(
    /\[\s*['"]minimal-clean['"]\s*,\s*['"]premium-luxury['"]\s*,\s*['"]modern-commerce['"]\s*,\s*['"]corporate-pro['"]\s*,\s*['"]food-restaurant['"]\s*,\s*['"]creative-tech['"]\s*,?\s*\]/g,
    "GOSME_FALLBACK_TEMPLATES",
  );

  patched = `${helperBlock}\n\n${patched}`;
  return {
    changed: patched !== jsCode,
    jsCode: patched,
    reason: "upgraded-legacy-6-to-dynamic-registry",
  };
}

/**
 * Pure function that patches a full n8n workflow JSON object for W1 (`fg1kGKB6ciYADxu9`).
 */
export function patchW1WorkflowObject(workflow, templates = loadRegistryTemplates()) {
  if (!workflow || typeof workflow !== "object") {
    throw new Error("Invalid workflow JSON object.");
  }
  if (workflow.id && workflow.id !== W1_WORKFLOW_ID) {
    throw new Error(
      `Refusing to patch workflow id="${workflow.id}". Only W1 (${W1_WORKFLOW_ID}) is authorized.`,
    );
  }

  const clone = structuredClone(workflow);
  const nodeReports = [];

  for (const node of clone.nodes ?? []) {
    const codeKey =
      typeof node?.parameters?.jsCode === "string"
        ? "jsCode"
        : typeof node?.parameters?.functionCode === "string"
          ? "functionCode"
          : null;
    if (!codeKey) continue;

    const result = patchW1CodeString(node.parameters[codeKey], templates);
    if (result.changed) {
      node.parameters[codeKey] = result.jsCode;
    }
    nodeReports.push({
      name: node.name,
      type: node.type,
      changed: result.changed,
      reason: result.reason,
    });
  }

  return {
    workflow: clone,
    changedCount: nodeReports.filter((r) => r.changed).length,
    nodeReports,
  };
}

/**
 * Strips read-only metadata accepted/rejected by n8n public REST API `PUT /api/v1/workflows/{id}`.
 */
export function toN8nPutPayload(workflow) {
  return {
    name: workflow.name,
    nodes: workflow.nodes,
    connections: workflow.connections,
    settings: workflow.settings ?? {},
    staticData: workflow.staticData ?? null,
  };
}

async function fetchLiveW1(baseUrl, apiKey) {
  const res = await fetch(`${baseUrl}/api/v1/workflows/${W1_WORKFLOW_ID}`, {
    headers: {
      Accept: "application/json",
      "X-N8N-API-KEY": apiKey,
    },
  });
  if (!res.ok) {
    throw new Error(`GET W1 failed with HTTP ${res.status}`);
  }
  return res.json();
}

async function putLiveW1(baseUrl, apiKey, payload) {
  const res = await fetch(`${baseUrl}/api/v1/workflows/${W1_WORKFLOW_ID}`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-N8N-API-KEY": apiKey,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`PUT W1 failed with HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  return res.json();
}

async function runCli() {
  const mode = process.argv[2] ?? "--inspect";
  const rollbackFile = process.argv[3];
  const baseUrl = (process.env.N8N_BASE_URL ?? "https://n8n.vividai.my").replace(/\/$/, "");
  const apiKey = (process.env.N8N_API_KEY ?? "").trim();

  if (!apiKey) {
    console.error(
      "[sync-w1] N8N_API_KEY is not set in environment. Export N8N_API_KEY in your shell (never paste in chat) and re-run.",
    );
    process.exit(2);
  }

  const live = await fetchLiveW1(baseUrl, apiKey);
  if (live.id === FORBIDDEN_W2_ID || live.id !== W1_WORKFLOW_ID) {
    throw new Error(`Safety abort: unexpected workflow ID ${live.id}`);
  }

  console.log(
    `[sync-w1] Loaded workflow id=${live.id} name="${live.name}" active=${Boolean(live.active)} versionId=${live.versionId ?? "n/a"} nodes=${(live.nodes ?? []).length}`,
  );

  if (mode === "--inspect") {
    for (const n of live.nodes ?? []) {
      const hasCode = Boolean(n?.parameters?.jsCode || n?.parameters?.functionCode);
      console.log(`  - [${n.type}] ${n.name}${hasCode ? " (Code node)" : ""}`);
    }
    return;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const backupPath = `/tmp/n8n-w1-backup-${W1_WORKFLOW_ID}-${stamp}.json`;
  fs.writeFileSync(backupPath, JSON.stringify(live, null, 2), { mode: 0o600 });
  console.log(`[sync-w1] Saved full local backup (0600) to ${backupPath}`);

  if (mode === "--rollback") {
    if (!rollbackFile || !fs.existsSync(rollbackFile)) {
      throw new Error("Usage: --rollback /tmp/n8n-w1-backup-....json");
    }
    const backup = JSON.parse(fs.readFileSync(rollbackFile, "utf8"));
    if (backup.id !== W1_WORKFLOW_ID) {
      throw new Error("Backup file is not W1.");
    }
    const restored = await putLiveW1(baseUrl, apiKey, toN8nPutPayload(backup));
    console.log(`[sync-w1] Rolled back W1 to backup. New versionId=${restored.versionId ?? "ok"}`);
    return;
  }

  const patched = patchW1WorkflowObject(live);
  for (const report of patched.nodeReports) {
    console.log(`  * Node "${report.name}": changed=${report.changed} (${report.reason})`);
  }

  if (mode === "--dry-run") {
    console.log(`[sync-w1] Dry-run complete (${patched.changedCount} node(s) would be updated). No live changes made.`);
    return;
  }

  if (mode === "--apply") {
    if (patched.changedCount === 0) {
      console.log("[sync-w1] Workflow is already up-to-date. Skipping PUT.");
      return;
    }
    const updated = await putLiveW1(baseUrl, apiKey, toN8nPutPayload(patched.workflow));
    console.log(
      `[sync-w1] Applied dynamic 20->50+ template upgrade to W1. New versionId=${updated.versionId ?? "ok"} active=${Boolean(updated.active)}`,
    );
    console.log(`[sync-w1] Rollback command if needed: node docs/infrastructure/n8n/sync-w1-dynamic-templates.mjs --rollback ${backupPath}`);
    return;
  }

  throw new Error(`Unknown flag "${mode}". Expected --inspect, --dry-run, --apply, or --rollback <file>.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli().catch((err) => {
    console.error(`[sync-w1] ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
