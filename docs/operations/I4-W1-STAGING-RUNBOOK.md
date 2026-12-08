# I4 — W1 synchronous invoke staging runbook

**Date:** 2026-12-08 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site`  
**PR:** #49 — branch `cursor/i4-w1-sync-integration-ca66`  
**Reviewed commit (code):** `a8caab4b12350b74825d4382451862a881d56050` (verify on branch before deploy)  
**Staging API (intended test target):** `https://api-staging.vividworks.my`  
**Production API:** `https://api.vividworks.my` — **out of scope** for I4 staging smoke  

**W1:** “VividAI - Design Agent” — workflow ID `fg1kGKB6ciYADxu9`  
**W1 webhook (production n8n URL):** `https://n8n.vividai.my/webhook/vividai/design-agent`  
**W2:** “VividAI - Design Agent (Async)” — workflow ID `sdbCW1olkS0QeMFf` — **must remain inactive (`active: false`)**  

This runbook prepares **authorized** staging integration only. It does not authorize merge, deploy, environment changes, or live tests by itself.

---

## 1. Pre-flight checklist

Complete before any live W1 call from staging.

| # | Check | Pass criterion |
|---|--------|----------------|
| 1 | Guru code review | PR #49 approved at the commit deployed to staging |
| 2 | Merge / deploy authorization | Written owner approval to merge **and** deploy to **staging** only |
| 3 | W2 status | n8n workflow `sdbCW1olkS0QeMFf` shows **`active: false`** |
| 4 | W1 status | W1 `fg1kGKB6ciYADxu9` **`active: true`** (expected; no workflow edits for I4) |
| 5 | Staging image | Staging Laravel app includes PR #49 code (`HttpDesignInvokeStub`, object-mode HTTP decode) |
| 6 | `VIVIDAI_DESIGN_AGENT_*` | URL, header name, and token all **SET** on staging (see §3) |
| 7 | Header pairing | `VIVIDAI_DESIGN_AGENT_HEADER` equals `X-VividAI-Key` and matches n8n webhook header name (see §4) |
| 8 | Timeout stack | All layers documented in §5 — **no increase** until measured limits are recorded |
| 9 | Callback unchanged | `VIVIDAI_CALLBACK_TOKEN` still **SET**; no middleware changes deployed for callback |
| 10 | I3 gates | Plan to re-run I3 B1–B3 (guest / unverified / wrong project) before happy path |
| 11 | Data policy | Use dedicated `request_id` values; do not delete production data; avoid vm100 |
| 12 | Rollback path | Owner can clear `VIVIDAI_DESIGN_AGENT_*` or redeploy prior image (§9) |

**Stop if any row fails.** Do not “test anyway” on production or vm100.

---

## 2. Staging environment variables (names and purpose)

Set only in **Coolify → staging Laravel API** (or equivalent staging runtime). **Never commit values.**

| Variable | Laravel config key | Purpose |
|----------|-------------------|---------|
| `VIVIDAI_DESIGN_AGENT_URL` | `services.vividai.design_agent_url` | Full W1 webhook URL Laravel POSTs to |
| `VIVIDAI_DESIGN_AGENT_HEADER` | `services.vividai.design_agent_header` | HTTP header name for n8n Header Auth (expected: `X-VividAI-Key`) |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | `services.vividai.design_agent_token` | Secret value sent in that header (paired with n8n credential) |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | `services.vividai.design_agent_timeout` | Guzzle client timeout (seconds); **default in repo: `120`** |
| `VIVIDAI_DESIGN_AGENT_MAX_RESPONSE_BYTES` | `services.vividai.design_agent_max_response_bytes` | Max raw W1 response size before decode (default `20480`) |
| `VIVIDAI_CALLBACK_TOKEN` | `services.vividai.callback_token` | Unchanged — async callback path; **not** used for W1 sync invoke |

### Expected staging values (non-secret)

| Variable | Expected |
|----------|----------|
| `VIVIDAI_DESIGN_AGENT_URL` | `https://n8n.vividai.my/webhook/vividai/design-agent` |
| `VIVIDAI_DESIGN_AGENT_HEADER` | `X-VividAI-Key` |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | `120` until timeout stack is aligned (§5) |

---

## 3. Verify configuration presence (SET / EMPTY only)

Run **on the staging container** after deploy, with owner authorization. Commands print only **SET** or **EMPTY**, not secret values.

```bash
cd /var/www/html
php artisan tinker --execute='
$v = config("services.vividai");
foreach ([
  "design_agent_url" => "VIVIDAI_DESIGN_AGENT_URL",
  "design_agent_header" => "VIVIDAI_DESIGN_AGENT_HEADER",
  "design_agent_token" => "VIVIDAI_DESIGN_AGENT_TOKEN",
] as $key => $label) {
  $val = $v[$key] ?? "";
  echo $label . "=" . ($val === "" ? "EMPTY" : "SET") . PHP_EOL;
}
echo "VIVIDAI_DESIGN_AGENT_TIMEOUT=" . (string) ($v["design_agent_timeout"] ?? "") . PHP_EOL;
echo "forwarding_enabled=" . (App\Support\DesignAgent\DesignAgentInvokeConfiguration::isForwardingEnabled() ? "yes" : "no") . PHP_EOL;
'
```

**Pass:** URL, header, and token are **SET**; `forwarding_enabled=yes`.  
**Fail:** Any of URL/header/token **EMPTY** → Laravel keeps `UnknownDesignInvokeStub` (no live W1).

**Blocked in this preparation task:** Running the above on live hosts requires owner SSH/deploy authorization.

---

## 4. Verify n8n Header Auth pairing (no secret output)

1. **n8n UI (read-only):** Open workflow `fg1kGKB6ciYADxu9` → webhook node “Design Request” → confirm header name **`X-VividAI-Key`** (n8n MCP trigger info matches this).
2. **Laravel:** Confirm `VIVIDAI_DESIGN_AGENT_HEADER` is **SET** to `X-VividAI-Key` (§3).
3. **Pairing test (authorized staging only):** Case **#5** in §6 — wrong token must **not** yield `sync_completed` or a completed generation with `sitespec`.

Do **not** echo `config('services.vividai.design_agent_token')`, Coolify env screens with values visible, or n8n credential values in tickets/logs.

---

## 5. Timeout compatibility checklist

**Do not raise `VIVIDAI_DESIGN_AGENT_TIMEOUT` until every layer below is measured and documented.**

W1 sync is documented at **~3 minutes** worst case (`docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md`). Laravel default is **120 seconds** (`DesignAgentHttpLimits::timeoutSeconds()`).

| Layer | How to inspect | Status (2026-12-08 prep) |
|-------|----------------|---------------------------|
| Laravel HTTP client | `VIVIDAI_DESIGN_AGENT_TIMEOUT` / config default **120** | **VERIFIED** (repo + `DesignAgentHttpLimits`) |
| PHP `max_execution_time` | `php -i` or `php artisan tinker` → `ini_get('max_execution_time')` on **staging** container | **NOT VERIFIED** (not set in `docker/php/vividworks.ini`; runtime default unknown) |
| PHP-FPM `request_terminate_timeout` | `www.conf` / pool on staging | **NOT VERIFIED** (not set in repo `docker/php/www.conf`) |
| nginx `fastcgi_read_timeout` | `nginx -T` on staging container | **NOT VERIFIED** (not set in repo `docker/nginx/default.conf`) |
| Coolify / Traefik ingress | Coolify proxy labels or Traefik dynamic config on VPS | **NOT VERIFIED** (requires host inspection; agent did not SSH) |
| n8n webhook / execution wait | n8n instance settings + W1 “Respond to Webhook” path | **NOT VERIFIED** (W1 **active** confirmed via n8n MCP; ceiling seconds not exposed) |

**Effective rule:** The **minimum** of these limits wins. If Laravel timeout is 120s and W1 runs ~180s, expect **`delivery_classification: unknown`**, attempt **ambiguous**, **no** `sync_completed`.

**Safe alignment (recommendation only — owner decision after measurement):**

1. Run one **authorized** staging W1 happy path with `request_id` prefixed `i4-staging-probe-` and record wall-clock time (redacted logs).
2. Read PHP-FPM, nginx, and proxy timeouts on the **staging** container only.
3. Only then choose a single new `VIVIDAI_DESIGN_AGENT_TIMEOUT` such that **client ≤ FPM ≤ nginx ≤ proxy ≤ n8n wait**, with margin.

---

## 6. Staging test cases (from I4 readiness plan §8)

Execute only on **`https://api-staging.vividworks.my`** after §1 passes. Use unique `request_id` per case. **No production / vm100.**

PR #49 **sync** contract (when forwarding enabled):

| `delivery_classification` | HTTP | Generation `status` | Notes |
|---------------------------|------|---------------------|--------|
| `sync_completed` | 200 | `completed` | `applied: true`, `sitespec` stored |
| `rejected_400` | 400 | `failed` | W1 `error_code: invalid_input` |
| `rejected_other` | 200 | `invoking` | W1 HTTP 401/403/5xx |
| `unknown` | 200 | `invoking` / ambiguous | Timeout, malformed JSON, identity mismatch, oversize body, semantic/structural failure |

| # | Case | Steps | Expected HTTP | Classification | DB / side effects |
|---|------|-------|---------------|----------------|-------------------|
| 1 | Valid user + owned project | Verified onboarded user; Sanctum; own `project_id` | **200** | `sync_completed` | `sitespec` set; generation `completed`; outbox `dead` |
| 2 | Laravel forwards to W1 | Same as #1; enable forwarding env | **200** | `sync_completed` | Audit: outbound POST to design-agent URL (ops logs / n8n execution list — redact headers) |
| 3 | W1 valid response | Happy path: `package: free`, `page_count: 1`, `design_mode: from_scratch` | **200** | `sync_completed` | Attempt terminal success; no `job_id` required |
| 4 | Field mapping | Compare API JSON + DB generation/attempt/outbox | **200** | `sync_completed` | `project_id` / `request_id` match; context row unchanged except generation fields |
| 5 | Invalid W1 auth | Staging token temporarily wrong **or** n8n credential mismatch (controlled) | **200** | `rejected_other` and/or `unknown` | **Not** `sync_completed`; no completed row with `sitespec` |
| 6 | W1 timeout | **Only if** stack forces timeout &lt; W1 duration (controlled) | **200** | `unknown` | `sitespec` null; not `completed` |
| 7 | W1 HTTP 5xx | If test hook available; else defer | **200** | `rejected_other` | No `sync_completed` |
| 8 | Invalid / incomplete W1 body | Truncated JSON or missing `sitespec` | **200** | `unknown` | Generation **not** `completed` with empty `sitespec` |
| 9 | No false success | Repeat failure cases | — | — | Count `completed` generations **without** `sitespec` = **0** |
| 10 | I3 gate unchanged | Guest; unverified; foreign `project_id` (I3 B1–B3) | **401** / **403** | — | No invoke reach W1; no new generation on auth failure |

Reference: `docs/foundation-identity/I3-STAGING-ACCEPTANCE-CHECKLIST.md` (B1–B3).

---

## 7. Evidence collection

- **Correlation:** `request_id` (client-chosen UUID) on every test.
- **API:** Store HTTP status and `delivery_classification` only; redact tokens and `Authorization` headers.
- **Database (staging):** `generations.status`, `generations.sitespec` IS NULL / NOT NULL, `generation_attempts.status`, `generation_outboxes.delivery_classification`.
- **n8n:** Execution ID and duration from n8n UI — **no** OpenRouter prompts or API keys in exports.
- **Logs:** Laravel `storage/logs` excerpts with secrets stripped.

---

## 8. Rollback (staging only)

| Action | Effect |
|--------|--------|
| Clear `VIVIDAI_DESIGN_AGENT_URL`, `HEADER`, `TOKEN` on staging | Forwarding disabled → `UnknownDesignInvokeStub` |
| Redeploy previous Laravel image / commit | Reverts I4 code path |
| W1 / W2 workflows | **No change** for rollback |
| Data | Do **not** mass-delete generations; mark failed/ambiguous rows per existing F1 ops tooling |

---

## 9. Stop conditions

Stop testing immediately if:

- Any request hits **production** API or production database.
- W2 shows **`active: true`** or async URL is configured by mistake.
- Unexpected `sync_completed` with invalid or empty `sitespec`.
- Token or callback secret appears in logs or ticket paste.
- Owner has not authorized live W1 / OpenRouter spend.

---

## 10. Related documents

- `docs/operations/I4-W1-INTEGRATION-READINESS-2026-12-08.md` — audit + staging plan source
- `docs/operations/I4-W1-SYNC-HTTP-LIMITS-2026-12-08.md` — timeout and response-size stack
- `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` — W1/W2 behaviour (~3 min sync)