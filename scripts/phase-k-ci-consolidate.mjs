import fs from "node:fs";
import path from "node:path";

const RENDERER_TEST_CLASSES = [
  "SitePublicationRollbackTest",
  "SiteReleasePublishTest",
  "SiteRenderIntegrationTest",
  "GenerationPreviewTest",
  "GenerationGrapesDraftTest",
  "SitePublicationHostTest",
];

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    return { _parse_error: String(err) };
  }
}

function unescapeXml(str) {
  return String(str ?? "")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function parseAttributes(raw) {
  const attrs = {};
  const re = /([a-zA-Z0-9_:-]+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    attrs[m[1]] = unescapeXml(m[2]);
  }
  return attrs;
}

function parseJunitXml(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const xml = fs.readFileSync(filePath, "utf8");
  const rootMatch = xml.match(/<testsuite\s+([^>]+)>/);
  const rootAttrs = rootMatch ? parseAttributes(rootMatch[1]) : {};
  const tests = Number(rootAttrs.tests ?? 0);
  const assertions = Number(rootAttrs.assertions ?? 0);
  const errors = Number(rootAttrs.errors ?? 0);
  const failures = Number(rootAttrs.failures ?? 0);
  const skipped = Number(rootAttrs.skipped ?? 0);
  const time = Number(rootAttrs.time ?? 0);

  const failedCases = [];
  const skippedCases = [];
  const caseRe = /<testcase\s+([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  let cm;
  while ((cm = caseRe.exec(xml)) !== null) {
    const attrs = parseAttributes(cm[1]);
    const body = cm[2] ?? "";
    const cls = attrs.class ?? attrs.classname ?? "";
    const name = attrs.name ?? "";
    if (/<failure\b|<error\b/.test(body)) {
      const msgMatch = body.match(/<(?:failure|error)[^>]*>([\s\S]*?)<\/(?:failure|error)>/);
      failedCases.push({
        class: cls,
        name,
        message: unescapeXml((msgMatch?.[1] ?? "").trim()).slice(0, 500),
      });
    } else if (/<skipped\b/.test(body)) {
      const skMatch = body.match(/<skipped[^>]*message="([^"]*)"/) || body.match(/<skipped[^>]*>([\s\S]*?)<\/skipped>/);
      const reason = unescapeXml((skMatch?.[1] ?? "").trim());
      const isRenderer =
        RENDERER_TEST_CLASSES.some((c) => cls.includes(c)) ||
        reason.includes("Renderer CLI not built");
      skippedCases.push({
        class: cls,
        name,
        reason,
        classification: isRenderer ? "SKIPPED / OUT-OF-SCOPE (Renderer CLI)" : "SKIPPED (UNEXPECTED)",
      });
    }
  }

  return {
    tests,
    assertions,
    errors,
    failures,
    skipped,
    passed: Math.max(0, tests - failures - errors - skipped),
    time,
    failedCases,
    skippedCases,
  };
}

function findFile(baseDir, name) {
  const candidates = [
    path.join(baseDir, name),
    path.join(baseDir, "phase-k-laravel-pgsql-artifacts", name),
    path.join(baseDir, "phase-k-admin-spa-artifacts", name),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return path.join(baseDir, name);
}

function statusFromJunit(j, exitCode) {
  if (!j) return "NOT VERIFIED";
  if (j.failures > 0 || j.errors > 0 || (exitCode !== undefined && exitCode !== 0)) return "FAIL";
  if (j.tests > 0 && j.passed === 0 && j.skipped > 0) return "SKIPPED";
  if (j.tests > 0) return "PASS";
  return "NOT VERIFIED";
}

const args = process.argv.slice(2);
const artifactsDir = args[0] || process.env.ARTIFACTS_DIR || "/tmp/phasek-download";
const outDir = args[1] || process.env.OUT_DIR || "/tmp/phasek-consolidated";
fs.mkdirSync(outDir, { recursive: true });

const stage1 = readJsonIfExists(findFile(artifactsDir, "stage1-env.json"));
const stage2 = readJsonIfExists(findFile(artifactsDir, "stage2-migrations.json"));
const laravelSummary = readJsonIfExists(findFile(artifactsDir, "laravel-stage-summary.json"));
const spaSummary = readJsonIfExists(findFile(artifactsDir, "admin-spa-summary.json"));
const vitestJson = readJsonIfExists(findFile(artifactsDir, "vitest-results.json"));

const jD1D3 = parseJunitXml(findFile(artifactsDir, "stage3-d1-d3.xml"));
const jD4 = parseJunitXml(findFile(artifactsDir, "stage3-d4.xml"));
const jF1F7 = parseJunitXml(findFile(artifactsDir, "stage4-f1-f7.xml"));
const jI1 = parseJunitXml(findFile(artifactsDir, "stage5-i1-auth.xml"));
const jPlatform = parseJunitXml(findFile(artifactsDir, "stage6-platform.xml"));
const jFull = parseJunitXml(findFile(artifactsDir, "stage7-full-laravel.xml"));

const s1Status = stage1 ? (stage1.status === "PASS" ? "PASS" : "FAIL") : "NOT VERIFIED";
const s2Status = stage2 ? (stage2.status === "PASS" ? "PASS" : "FAIL") : "NOT VERIFIED";
const s3D1D3Status = statusFromJunit(jD1D3, laravelSummary?.stages?.stage3_d1_d3?.exit_code);
const s3D4Status = statusFromJunit(jD4, laravelSummary?.stages?.stage3_d4?.exit_code);
const s4Status = statusFromJunit(jF1F7, laravelSummary?.stages?.stage4_f1_f7?.exit_code);
const s5Status = statusFromJunit(jI1, laravelSummary?.stages?.stage5_i1_auth?.exit_code);
const s6Status = statusFromJunit(jPlatform, laravelSummary?.stages?.stage6_platform?.exit_code);
const s7Status = statusFromJunit(jFull, laravelSummary?.stages?.stage7_full_laravel?.exit_code);

const shaLaravel = stage1?.commit_sha ?? laravelSummary?.commit_sha ?? null;
const shaSpa = spaSummary?.commit_sha ?? null;
const shaMatch = Boolean(shaLaravel && shaSpa && shaLaravel === shaSpa);

const unexpectedSkips = (jFull?.skippedCases ?? []).filter(
  (s) => !s.classification.startsWith("SKIPPED / OUT-OF-SCOPE"),
);
const rendererSkips = (jFull?.skippedCases ?? []).filter((s) =>
  s.classification.startsWith("SKIPPED / OUT-OF-SCOPE"),
);

const spaVitestPassed =
  spaSummary?.vitest_exit_code === 0 && (vitestJson ? vitestJson.success === true : true);
const spaBuildPassed = spaSummary?.build_exit_code === 0;
const spaTypecheckErrors = Number(spaSummary?.typecheck_error_count ?? -1);
const spaRoleMatrixTsErrors = Number(spaSummary?.platform_role_matrix_ts_errors ?? -1);

const missingCore =
  !stage1 || !stage2 || !jD1D3 || !jD4 || !jF1F7 || !jI1 || !jPlatform || !jFull || !spaSummary;

const hasFailure =
  s1Status === "FAIL" ||
  s2Status === "FAIL" ||
  s3D1D3Status === "FAIL" ||
  s3D1D3Status === "SKIPPED" ||
  s3D4Status === "FAIL" ||
  s3D4Status === "SKIPPED" ||
  s4Status === "FAIL" ||
  s5Status === "FAIL" ||
  s6Status === "FAIL" ||
  s7Status === "FAIL" ||
  !shaMatch ||
  !spaVitestPassed ||
  !spaBuildPassed ||
  spaRoleMatrixTsErrors > 0;

let verdict = "PASS";
if (hasFailure) {
  verdict = "FAIL";
} else if (missingCore) {
  verdict = "INSUFFICIENT EVIDENCE";
} else if (spaTypecheckErrors > 0 || rendererSkips.length > 0 || unexpectedSkips.length > 0) {
  verdict = "PASS WITH CONDITIONS";
}

const summary = {
  verdict,
  generated_at: new Date().toISOString(),
  commit_sha: shaLaravel ?? shaSpa ?? "UNKNOWN",
  laravel_commit_sha: shaLaravel,
  admin_spa_commit_sha: shaSpa,
  commit_sha_match: shaMatch,
  release_scope: "Phase K API-only (baseline 780d24c)",
  php_version: stage1?.php_version ?? "UNKNOWN",
  postgresql_version: stage1?.postgresql_version ?? "UNKNOWN",
  database_isolation: stage1?.isolation ?? {},
  stages: {
    stage1_env_baseline_isolation: s1Status,
    stage2_migrations_schema: {
      status: s2Status,
      migration_count: stage2?.migration_count ?? null,
      phase_i_migration_absent: stage2?.phase_i_migration_absent ?? null,
      permissions_override_absent: stage2?.permissions_override_absent ?? null,
    },
    stage3_d1_d3_pgsql: { status: s3D1D3Status, ...(jD1D3 ?? {}) },
    stage3_d4_composite_fk: { status: s3D4Status, ...(jD4 ?? {}) },
    stage4_f1_f7: { status: s4Status, ...(jF1F7 ?? {}) },
    stage5_i1_auth: { status: s5Status, ...(jI1 ?? {}) },
    stage6_platform_admin: {
      status: s6Status,
      ...(jPlatform ?? {}),
      customers_management_test: "NOT APPLICABLE (absent on 780d24c baseline)",
    },
    stage7_full_laravel: {
      status: s7Status,
      ...(jFull ?? {}),
      renderer_out_of_scope_skipped_count: rendererSkips.length,
      unexpected_skipped_count: unexpectedSkips.length,
    },
    stage8_admin_spa: {
      typecheck_exit_code: spaSummary?.typecheck_exit_code ?? null,
      typecheck_error_count: spaSummary?.typecheck_error_count ?? null,
      platform_role_matrix_ts_errors: spaSummary?.platform_role_matrix_ts_errors ?? null,
      vitest_exit_code: spaSummary?.vitest_exit_code ?? null,
      vitest_num_passed_tests: vitestJson?.numPassedTests ?? null,
      vitest_num_failed_tests: vitestJson?.numFailedTests ?? null,
      vitest_num_total_tests: vitestJson?.numTotalTests ?? null,
      build_exit_code: spaSummary?.build_exit_code ?? null,
    },
  },
  skipped_classification: {
    renderer_out_of_scope: rendererSkips,
    unexpected: unexpectedSkips,
    not_applicable: [
      {
        test: "laravel/tests/Feature/Platform/PlatformAdminCustomersManagementTest.php",
        classification: "NOT APPLICABLE",
        reason: "Fasa D test file does not exist on isolated 780d24c API-only baseline.",
      },
    ],
  },
};

const fmtJunit = (j, st) =>
  j
    ? `${st} (${j.passed} passed, ${j.failures} failed, ${j.errors} errors, ${j.skipped} skipped, ${j.assertions} assertions)`
    : st;

const md = [
  "# GOSME Phase K — Consolidated PostgreSQL Verification Report",
  "",
  "| Field | Value |",
  "|---|---|",
  `| **Overall Verdict** | **\`${verdict}\`** |`,
  `| **Tested Commit SHA (Laravel)** | \`${shaLaravel ?? "MISSING"}\` |`,
  `| **Tested Commit SHA (Admin SPA)** | \`${shaSpa ?? "MISSING"}\` |`,
  `| **SHA Match Across Jobs** | \`${shaMatch ? "EXACT MATCH" : "MISMATCH"}\` |`,
  `| **Release Scope** | Phase K API-only (baseline \`780d24c2be40535c942d96008c3937f23a6b4469\`) |`,
  `| **PHP Version** | \`${summary.php_version}\` |`,
  `| **PostgreSQL Version** | \`${summary.postgresql_version}\` |`,
  `| **Generated At** | \`${summary.generated_at}\` |`,
  "",
  "## Stage Results",
  "",
  "| Stage | Result |",
  "|---|---|",
  `| **Stage 1 — Environment, Baseline & DB Isolation** | \`${s1Status}\` |`,
  `| **Stage 2 — Migrations & Schema Verification** | \`${s2Status}\` (migrations: ${stage2?.migration_count ?? "?"}, Phase I absent: ${stage2?.phase_i_migration_absent ?? "?"}, \`permissions_override\` absent: ${stage2?.permissions_override_absent ?? "?"}) |`,
  `| **Stage 3 — D1–D3 PostgreSQL Compatibility** | ${fmtJunit(jD1D3, s3D1D3Status)} |`,
  `| **Stage 3 — D4 Composite FK (PostgreSQL)** | ${fmtJunit(jD4, s3D4Status)} |`,
  `| **Stage 4 — Phase K F1–F7** | ${fmtJunit(jF1F7, s4Status)} |`,
  `| **Stage 5 — I1 & Auth Regression** | ${fmtJunit(jI1, s5Status)} |`,
  `| **Stage 6 — Platform Admin Regression** | ${fmtJunit(jPlatform, s6Status)} |`,
  `| **Stage 7 — Full Laravel Suite** | ${fmtJunit(jFull, s7Status)} |`,
  `| **Stage 8 — Admin SPA Typecheck** | exit \`${spaSummary?.typecheck_exit_code ?? "?"}\` (${spaSummary?.typecheck_error_count ?? "?"} errors; \`platformRoleMatrixCanonical.test.ts\`: ${spaSummary?.platform_role_matrix_ts_errors ?? "?"} errors) |`,
  `| **Stage 8 — Admin SPA Vitest** | exit \`${spaSummary?.vitest_exit_code ?? "?"}\` (${vitestJson?.numPassedTests ?? "?"}/${vitestJson?.numTotalTests ?? "?"} passed, ${vitestJson?.numFailedTests ?? "?"} failed) |`,
  `| **Stage 8 — Admin SPA Vite Build** | exit \`${spaSummary?.build_exit_code ?? "?"}\` |`,
  "",
  "## Skipped & NOT APPLICABLE Classification",
  "",
  `- **\`PlatformAdminCustomersManagementTest.php\`:** \`NOT APPLICABLE\` (Fasa D test absent on baseline \`780d24c\`).`,
  `- **Renderer CLI skipped tests (\`OUT-OF-SCOPE\`):** \`${rendererSkips.length}\` (never counted as PASS).`,
  `- **Unexpected skipped tests:** \`${unexpectedSkips.length}\`.`,
  "",
];

if (unexpectedSkips.length > 0) {
  md.push("### Unexpected Skipped Tests", "");
  for (const s of unexpectedSkips) {
    md.push(`- \`${s.class}::${s.name}\` — ${s.reason || "No reason recorded"}`);
  }
  md.push("");
}

const allFailures = [
  ...(jD1D3?.failedCases ?? []).map((f) => ({ stage: "Stage 3 (D1–D3)", ...f })),
  ...(jD4?.failedCases ?? []).map((f) => ({ stage: "Stage 3 (D4)", ...f })),
  ...(jF1F7?.failedCases ?? []).map((f) => ({ stage: "Stage 4 (F1–F7)", ...f })),
  ...(jI1?.failedCases ?? []).map((f) => ({ stage: "Stage 5 (I1/Auth)", ...f })),
  ...(jPlatform?.failedCases ?? []).map((f) => ({ stage: "Stage 6 (Platform)", ...f })),
  ...(jFull?.failedCases ?? []).map((f) => ({ stage: "Stage 7 (Full Laravel)", ...f })),
];

if (allFailures.length > 0) {
  md.push("## Failed Test Details", "");
  for (const f of allFailures) {
    md.push(`- **[${f.stage}]** \`${f.class}::${f.name}\`: ${f.message.replace(/\r?\n/g, " ")}`);
  }
  md.push("");
}

if (spaSummary?.typecheck_output_excerpt) {
  md.push("## Admin SPA Typecheck Output", "", "```text", spaSummary.typecheck_output_excerpt, "```", "");
}

const mdText = md.join("\n");
fs.writeFileSync(path.join(outDir, "GOSME-PHASE-K-CONSOLIDATED-POSTGRESQL-VERIFICATION-REPORT.md"), mdText, "utf8");
fs.writeFileSync(path.join(outDir, "phase-k-consolidated-summary.json"), JSON.stringify(summary, null, 2) + "\n", "utf8");

if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, mdText + "\n", "utf8");
}

console.log(`VERDICT=${verdict}`);
console.log(`REPORT=${path.join(outDir, "GOSME-PHASE-K-CONSOLIDATED-POSTGRESQL-VERIFICATION-REPORT.md")}`);
const esc = (s) => String(s ?? "").replace(/%/g, "%25").replace(/\r/g, "").replace(/\n/g, " ");
console.log(`::notice title=Phase K Verdict::verdict=${verdict} sha=${summary.commit_sha} shaMatch=${shaMatch} php=${summary.php_version} pg=${summary.postgresql_version}`);
console.log(`::notice title=Phase K Laravel Metrics::S1=${s1Status} S2=${s2Status}(mig=${stage2?.migration_count ?? "?"},phaseI_absent=${stage2?.phase_i_migration_absent ?? "?"}) D1D3=${fmtJunit(jD1D3, s3D1D3Status)} D4=${fmtJunit(jD4, s3D4Status)} F1F7=${fmtJunit(jF1F7, s4Status)} I1=${fmtJunit(jI1, s5Status)} Platform=${fmtJunit(jPlatform, s6Status)} Full=${fmtJunit(jFull, s7Status)} rendererSkips=${rendererSkips.length} unexpectedSkips=${unexpectedSkips.length}`);
console.log(`::notice title=Phase K Admin SPA Metrics::tscExit=${spaSummary?.typecheck_exit_code ?? "?"} tscErr=${spaSummary?.typecheck_error_count ?? "?"} roleMatrixErr=${spaSummary?.platform_role_matrix_ts_errors ?? "?"} vitest=${vitestJson?.numPassedTests ?? "?"}/${vitestJson?.numTotalTests ?? "?"}(fail=${vitestJson?.numFailedTests ?? "?"}) buildExit=${spaSummary?.build_exit_code ?? "?"}`);
const seenFailures = new Set();
const uniqueFailures = [];
for (const f of allFailures) {
  const key = `${f.class}::${f.name}`;
  if (seenFailures.has(key)) continue;
  seenFailures.add(key);
  uniqueFailures.push(f);
}
for (const f of uniqueFailures.slice(0, 30)) {
  console.log(`::error title=Phase K Failed Test (${esc(f.stage)})::${esc(f.class)}::${esc(f.name)} - ${esc(f.message).slice(0, 220)}`);
}
if (verdict === "FAIL" || verdict === "INSUFFICIENT EVIDENCE") {
  process.exit(1);
}
