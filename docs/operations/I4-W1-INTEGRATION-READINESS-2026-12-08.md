# I4 — W1 Design Agent integration readiness (read-only audit)

**Date:** 2026-12-08 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` @ `main` **`19f92e2`**  
**Production API:** `https://api.vividworks.my` (Laravel image / deploy fingerprint at I3 G5: **`774e68a`**)  
**n8n W1:** “VividAI - Design Agent” — workflow ID **`fg1kGKB6ciYADxu9`**  
**W1 webhook (documented):** `POST https://n8n.vividai.my/webhook/vividai/design-agent`  
**W2 async (`sdbCW1olkS0QeMFf`):** **inactive** — out of scope for this audit (must remain OFF).

This document is a **read-only** audit. No Laravel, W1, environment, or live webhook changes were made during its preparation.

---

## Executive verdict

| Verdict | **NOT READY FOR STAGING** |
|--------|---------------------------|
| Primary reason | Production and staging **never call W1** today (`UnknownDesignInvokeStub`). `HttpDesignAgentClient` is registered but **unused** on the invoke path. |
| Secondary reasons | F1 lifecycle is built for **async** delivery (`accepted_202` + `job_id`, SiteSpec via **`POST /api/ai/design-callback`**). W1 is **synchronous** (`HTTP 200`, `status: ok`, inline `sitespec`). No mapper or persistence path exists for a successful sync invoke. |
| Configuration | `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` are **EMPTY** on staging and production (resolved Laravel `config('services.vividai.*')` via read-only `tinker`). |

Staging integration tests should wait until **minimal wiring + sync-response mapping** is implemented and env vars are set under owner control.

---

## 1. Current architecture and fingerprints

```text
Client (Sanctum + verified)
  → POST /api/ai/design-generations  [I3: ProjectAuthorizer on project_id]
  → DesignGenerationService
       persist generation / attempt / outbox (webhookBody)
       DesignInvokeStub::classify(payload)   ← NOT HttpDesignAgentClient
       F1MockDispatcher::apply(classification)
  → HTTP response (202 / 400 / 200 + delivery_classification)

SiteSpec today: only DesignCallbackStore after POST /api/ai/design-callback (X-VividAI-Callback-Token).

n8n W1 (sync): webhook → validate → OpenRouter → Validate Design Spec → Respond Success (200 + sitespec).
n8n W2 (async): inactive — would 202 + callback; not used.
```

| Fingerprint | Value |
|-------------|--------|
| Git `main` (audit) | `19f92e2ece8f153cbaed81eab5b6174aa221ba51` |
| I3 prod deploy ref | `774e68a` (see `docs/foundation-identity/I3-PRODUCTION-EXECUTION-2026-12-08.md`) |
| W1 workflow | `fg1kGKB6ciYADxu9`, **`active: true`**, `updatedAt: 2026-11-20T06:58:21.035Z`, **18 nodes** (n8n MCP `get_workflow_details`, 2026-12-08) |
| W2 workflow | `sdbCW1olkS0QeMFf`, **inactive** (repo + prior ops docs) |

---

## 2. Laravel integration status

### 2.1 Bindings (`AppServiceProvider`)

| Interface | Implementation | Used on live invoke path? |
|-----------|----------------|---------------------------|
| `DesignAgentClient` | `HttpDesignAgentClient` | **No** — nothing in `DesignGenerationService` injects or calls it |
| `DesignInvokeStub` | `UnknownDesignInvokeStub` | **Yes** — always returns `InvokeClassification::unknown()` |

**Production behaviour today:** every successful F1 create ends in `delivery_classification: unknown`, parent `status: invoking`, attempt `ambiguous` (matches I3 B5 smoke with stub).

### 2.2 `HttpDesignAgentClient` completeness

**Usable as a transport layer** when config is set:

- POST JSON to `config('services.vividai.design_agent_url')`.
- `timeout` from `design_agent_timeout` (default **120** seconds).
- Optional auth: if **both** `design_agent_header` and `design_agent_token` are non-empty, sets that header.
- `ConnectionException` → `RuntimeException('Design Agent could not be reached.')`.
- Otherwise returns `DesignAgentResponse($response->status(), $response->json())` — **no** mapping to F1 classifications.

**Gaps:**

- Empty URL → `RuntimeException` before HTTP (not converted to `recordUnknown` unless thrown from a future stub).
- HTTP **4xx/5xx**, **timeouts** surfaced as non-2xx status: **not** interpreted; no dedicated handling in service layer.
- **Not covered by automated tests** (Feature tests bind a throwing `DesignAgentClient` and mock `DesignInvokeStub` only).

### 2.3 Stub vs HTTP — selection conditions (actual code)

There is **no** runtime switch. **`DesignInvokeStub` is always `UnknownDesignInvokeStub`** unless tests (or future provider change) override the binding.

`HttpDesignAgentClient` is never selected automatically from env; a future `DesignInvokeStub` implementation would need to call `DesignAgentClient::send()` and map the result.

### 2.4 Outbound payload (`DesignGenerationService::webhookBody`)

Built after Laravel validation:

| Field | Source |
|-------|--------|
| `project_id`, `request_id`, `page_count`, `package`, `design_mode`, `language` | Request input |
| `active_templates` | `ActiveTemplateCatalogue::ids()` (client cannot override) |
| `business` | `{ name, category, description }` |
| `template_id` | Optional string |
| `template_inspiration` | Optional object when `design_mode === template_inspired` |

**Not sent by Laravel:** `theme_override`, `brand_colors` (W1 treats these as **optional** when present).

### 2.5 Inbound API (`DesignGenerationController`)

- Requires `auth:sanctum` + `verified` (I3 gate — **do not modify** for I4).
- `ProjectAuthorizer::assertUserOwnsProjectId` when `project_id` is a non-empty string.
- Delegates to `DesignGenerationService::generate()`; returns `$result->body` + HTTP status.

### 2.6 F1 dispatcher expectations (`F1MockDispatcher` + `InvokeClassification`)

| Classification | HTTP to client | DB effect (summary) |
|----------------|----------------|---------------------|
| `accepted_202` | **202**, `job_id`, `status: accepted` | Attempt accepted; **no** `sitespec` until callback |
| `rejected_400` | **400**, `error_code: invalid_input` | Generation **failed** (terminal) |
| `rejected_other` | **200**, `delivery_classification: rejected_other` | `invoking` |
| `unknown` | **200**, `delivery_classification: unknown`, `attempt_status: ambiguous` | `invoking` / ambiguous |
| `confirmed_not_sent` | Resend path only | — |

**Sync W1 success** (`200`, `status: ok`, `sitespec`) does **not** match any supported classification without new logic. Feeding it as `accepted_202` would require a `job_id` W1 does not return and would still leave `sitespec` null.

### 2.7 Callback vs synchronous assumptions

- Class doc on `DesignGenerationService`: *“SiteSpec is written only by a later callback.”*
- Tests assert `assertNull($generation->sitespec)` after `accepted_202`.
- **`HttpDesignAgentClient` and W1 are not referenced** in the invoke lifecycle.
- W2 / callback path remains the documented way to deliver SiteSpec when using async (`docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` §8). I4 targets **direct W1 sync**, which requires a **new** apply path (reuse `DesignCallbackRules` / `DesignCallbackStore` internally, or new `InvokeClassification` + dispatcher branch).

### 2.8 Tests (existing)

| Area | Coverage |
|------|----------|
| F1 validation, stub classifications, outbox states | `DesignGenerationTest`, `F1MockLifecycleTest` |
| I3 auth / project ownership | `AuthenticatesProjectOwner`, generation feature tests |
| `HttpDesignAgentClient` | **None** |
| Live W1 / OpenRouter | **None** (by design) |

---

## 3. W1 workflow status (`fg1kGKB6ciYADxu9`)

Verified via n8n MCP (**active**, 18 nodes). Credential **names** only (no values):

| Item | Value |
|------|--------|
| Webhook node | **Design Request** |
| Method / path | **POST** `vividai/design-agent` |
| Auth | `headerAuth` → credential name **`Header Auth account`** (`httpHeaderAuth`) |
| Documented caller header | **`X-VividAI-Key`** (`docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md` §5–8) — must match `VIVIDAI_DESIGN_AGENT_HEADER` + token in Laravel env |
| Response mode | `responseNode` → terminal **respondToWebhook** nodes |

### 3.1 Node execution sequence (happy path)

`Design Request` → `Validate Request` → `Request Valid?` → `Route Model` → `Package Allowed?` → `Fetch Media Catalogue` → `Build Design Prompt` → `Prompt Ready?` → `Call OpenRouter` → `Parse & Evaluate` → `Response Usable?` → `Validate Design Spec` → `Spec Valid?` → **`Respond Success`**

Error paths (examples): `Respond Invalid Request`, `Package Not Allowed`, `Respond API Failure`, `Respond Spec Invalid`.

### 3.2 Request validation (Validate Request)

- Expects JSON **object** body (n8n webhook body wrapper).
- **Required (representative):** `project_id`, `request_id`, `page_count` (1–3), `package`, `design_mode`, `language`, `active_templates`, `business` fields (supports `business.name` / legacy aliases), `template_inspiration` when `design_mode === template_inspired`.
- **Optional:** `theme_override`, `brand_colors`, `template_id`.
- Invalid: structured envelope with `status: error`, `error_code` (e.g. **`invalid_input`**), `http_status` **400** (typical), `retryable: false`.

### 3.3 Success response (`Validate Design Spec` → `Respond Success`)

- HTTP status: **`200`** (`$json.http_status`).
- Body (`responseBody` = `$json.response`):

```json
{
  "schema_version": "1.1",
  "status": "ok",
  "request_id": "...",
  "project_id": "...",
  "package": "...",
  "sitespec": { },
  "media_allowlist": [],
  "revision_metadata": { }
}
```

- **No `job_id`** on success.

### 3.4 Error responses (representative)

- **Parse & Evaluate** / API failures: `status: error`, `error_code`, `http_status`, `message`, `usage` stub, `retryable: false`.
- Terminal nodes mirror `response` + dynamic `responseCode` from `http_status`.

### 3.5 Timeout behaviour

- OpenRouter HTTP node + overall webhook wait: bounded by n8n / platform (W1 doc cites **~3 minutes** for full sync path).
- Laravel client default timeout **120s** (`VIVIDAI_DESIGN_AGENT_TIMEOUT`) — **may be shorter than W1 worst case** (compatibility risk for staging).

### 3.6 Media catalogue

- `Fetch Media Catalogue` HTTP node runs before prompt build; allowlist flows into success `media_allowlist` and spec validation context.

---

## 4. Contract compatibility matrix

Status codes: **Match** = compatible without code change; **Gap** = needs implementation or config; **N/A** = not applicable on that hop.

| Field / concern | Laravel sends | W1 expects | W1 returns (success) | Laravel expects (F1 today) | Status |
|-----------------|-----------------|------------|-------------------------|----------------------------|--------|
| Transport | (not sent) | POST JSON + header auth | HTTP **200** | Stub only; HTTP client unused | **Gap** |
| `project_id` | string | required | echoed | persisted / echoed | **Match** |
| `request_id` | string | required | echoed | persisted / echoed | **Match** |
| `page_count` | int 1–3 | required | used in pipeline | in outbox body | **Match** |
| `package` | free/grow/pro/elite | required + allowed gate | in response | not required on invoke response | **Match** |
| `design_mode` | enum | required | metadata | in outbox | **Match** |
| `language` | ms/en | required | used in prompt | in outbox | **Match** |
| `active_templates` | catalogue ids | required array | validated in spec stage | forced catalogue | **Match** |
| `business` | `{name,category,description}` | required (aliases ok) | used in prompt | validated | **Match** |
| `template_inspiration` | if template_inspired | required | metadata | validated | **Match** |
| `template_id` | optional | optional | optional | optional | **Match** |
| `theme_override` | not sent | optional | n/a | n/a | **Match** (optional) |
| `brand_colors` | not sent | optional | n/a | n/a | **Match** (optional) |
| `schema_version` | n/a | n/a | **1.1** | callback rules use 1.1 | **Match** (for sitespec path) |
| `status` | n/a | n/a | **`ok`** | invoke expects delivery class, not sitespec status | **Gap** |
| `sitespec` | n/a | n/a | object | **only via callback** today | **Gap** |
| `job_id` | n/a | n/a | **absent** | **`accepted_202` requires `job_id`** | **Gap** |
| HTTP status success | n/a | n/a | **200** | **202** for accepted async | **Gap** |
| `error_code` / `invalid_input` | n/a | on 400 errors | `invalid_input` etc. | `rejected_400` if HTTP 400 + `invalid_input` | **Match** *if* stub maps |
| Auth header | config header+token | Header Auth account | 401 if wrong | `rejected_other` (401) or `unknown` if unmapped | **Gap** (mapping + env) |
| Timeout | 120s client | long-running sync | n/a | `unknown` / operational unconfirmed paths | **Gap** (align timeouts) |

**Conclusion:** Request body alignment is **good** for a standard F1 payload. **Response and lifecycle alignment is not** — sync W1 success cannot be applied with current `F1MockDispatcher` alone.

---

## 5. Environment readiness (SET / EMPTY only)

Resolved via read-only `php artisan tinker` on **staging** (Coolify API container) and **production** (vm100) on **2026-12-08**. Values were **not** read or logged.

| Variable | Laravel `config` key | Staging | Production |
|----------|----------------------|---------|------------|
| `VIVIDAI_CALLBACK_TOKEN` | `callback_token` | **SET** | **SET** |
| `VIVIDAI_CALLBACK_MAX_BYTES` | `callback_max_bytes` | **SET** | **SET** |
| `VIVIDAI_DESIGN_AGENT_URL` | `design_agent_url` | **EMPTY** | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_HEADER` | `design_agent_header` | **EMPTY** | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | `design_agent_token` | **EMPTY** | **EMPTY** |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | `design_agent_timeout` | **SET** | **SET** |

Expected staging URL (documentation only, not verified live):  
`https://n8n.vividai.my/webhook/vividai/design-agent`

### 5.1 Config cache / PHP-FPM

- After `.env` changes on vm100/Coolify: run **`php artisan config:clear`**; use **`config:cache`** only if that host already standardises on cached config (see `docs/foundation-identity/I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md`).
- Reload **PHP-FPM** (or recycle the app container) when opcache/config caching could serve stale `services.vividai` values.

---

## 6. Identified gaps and blockers

| ID | Blocker | Severity |
|----|---------|----------|
| B1 | `UnknownDesignInvokeStub` — no HTTP invoke | **Blocking** |
| B2 | No `DesignInvokeStub` → `InvokeClassification` mapper for W1 sync **`200` / `status: ok` / `sitespec`** | **Blocking** |
| B3 | F1 dispatcher / API shaped for **`202` + `job_id`**, not inline SiteSpec | **Blocking** |
| B4 | Design-agent env **URL / HEADER / TOKEN** empty on staging & prod | **Blocking** |
| B5 | Laravel timeout **120s** vs W1 sync duration (up to ~3 min documented) | **Risk** |
| B6 | `HttpDesignAgentClient` only catches `ConnectionException`; other failures depend on future stub | **Risk** |
| B7 | No automated tests for HTTP client or W1 mapping | **Risk** for staging sign-off |
| B8 | W1 header token rotation / pairing with n8n **Header Auth account** | **Ops** (owner; not verified in this audit) |

**Non-blockers (preserve):**

- I3 Sanctum + verified + `ProjectAuthorizer` — unchanged.
- W2 remains OFF.
- Callback token and middleware on `/api/ai/design-callback` — unchanged.

---

## 7. Proposed minimal implementation changes (for Khairul review — not executed)

1. **`HttpDesignInvokeStub`** (name illustrative) implementing `DesignInvokeStub`:
   - Call `DesignAgentClient::send($payload)`.
   - Map: `400` + `error_code === invalid_input` → `InvokeClassification::rejected400(...)`.
   - Map: other HTTP status → `rejectedOther` or `unknown` per explicit matrix (document in PR).
   - Map: `200` + `status === ok` + valid `sitespec` → **new** classification (e.g. `sync_ok`) **or** internal reuse of `DesignCallbackRules::parse` + `DesignCallbackStore` in the same transaction as outbox close (preferred to avoid duplicating SiteSpec validation).

2. **`AppServiceProvider`**: bind `DesignInvokeStub` to HTTP stub when `design_agent_url` (and header+token) configured; else keep `UnknownDesignInvokeStub` for safe default.

3. **`F1MockDispatcher`**: one new branch for sync success — terminal generation state with `sitespec` applied (mirror callback success semantics); **do not** fake `job_id` unless product accepts hybrid model.

4. **Tests**: unit/feature tests for mapper with `Http::fake()`; extend Feature test to assert sitespec persistence on sync success; keep I3 auth tests intact.

5. **Staging env** (owner): set `VIVIDAI_DESIGN_AGENT_URL`, `VIVIDAI_DESIGN_AGENT_HEADER=X-VividAI-Key`, `VIVIDAI_DESIGN_AGENT_TOKEN` (paired to n8n credential), consider **`VIVIDAI_DESIGN_AGENT_TIMEOUT=180`** (or 240) after measuring W1 p95.

6. **Do not** enable W2 or change marketing CTA for I4.

---

## 8. Staging test plan (do not execute until B1–B4 resolved)

Use **staging API** + **live W1** only after explicit owner authorization. No production generations.

| # | Case | Steps | Expected HTTP | Delivery / classification | DB side effects |
|---|------|-------|---------------|---------------------------|-----------------|
| 1 | Valid user + owned project | Sanctum verified user; real `project_id` from onboarding | **202** or **200** per implemented sync contract | Success class documented in PR | Generation not left in false `accepted` without sitespec |
| 2 | Laravel forwards to W1 | Enable HTTP stub; valid payload | Success response | Outbox `dead` with correct classification | Outbox body matches `webhookBody` |
| 3 | W1 valid Design Agent response | Happy path payload (free, from_scratch, page_count 1) | Per mapper | Sync success | `sitespec` populated; attempt terminal success |
| 4 | Laravel maps response | Assert JSON fields + audit rows | Client body matches spec | — | Context unchanged except generation fields |
| 5 | Invalid W1 auth | Wrong/missing `VIVIDAI_DESIGN_AGENT_TOKEN` | **200** `rejected_other` and/or `unknown` per mapper | Not `accepted_202` | No false success; attempt not `accepted` with fake job |
| 6 | W1 timeout | Lower timeout or stall (controlled) | **200** `unknown` or operational path | `ambiguous` / `invoking` | No sitespec; no terminal success |
| 7 | W1 HTTP error (5xx) | Simulate or use test hook if available | **200** `rejected_other` or `unknown` | Per mapper | No sitespec |
| 8 | Invalid/incomplete W1 body | Truncate JSON / missing `sitespec` | **422** or **200** unknown | Must not mark complete | Failed or ambiguous — **not** `completed` with empty sitespec |
| 9 | No false success records | Repeat 5–8 | — | — | Count generations in `accepted`/`completed` without sitespec = **0** |
| 10 | I3 gate unchanged | Guest → **401**; unverified → **403**; wrong `project_id` → **403** | Unchanged from I3 B1–B3 | Stub not reached | No new generation row on auth failure |

**Evidence to collect:** request/response correlation ids (`request_id`), redacted audit log excerpts, DB row snapshots (status, `sitespec` nullability).

---

## 9. Rollback approach

| Layer | Rollback |
|-------|----------|
| Laravel deploy | Redeploy previous image/commit; restore `DesignInvokeStub` → `UnknownDesignInvokeStub` binding |
| Staging/prod env | Clear `VIVIDAI_DESIGN_AGENT_*` to return to safe non-forwarding behaviour |
| W1 | **No change** in I4 — workflow stays as-is |
| Data | Ambiguous generations from failed staging tests: use existing F1 **operational unconfirmed / reopen** tooling; do not delete prod data in rollback |

---

## 10. Production prerequisites (after staging sign-off)

1. Written owner gate for **production W1** traffic (separate from staging).
2. `VIVIDAI_DESIGN_AGENT_*` set on vm100 with same header name as n8n **Header Auth account**.
3. Deploy commit containing HTTP stub + sync mapper + tests green in CI.
4. Confirm timeout alignment with W1 p95 latency.
5. Monitor: audit events `delivery_*`, OpenRouter error rate on n8n, Laravel `ambiguous` rate.
6. I3 gate regression: run B1–B6 subset (auth + callback token unchanged).
7. **Do not** activate W2 until a separate decision.

---

## 11. Explicitly NOT VERIFIED

- Live `POST` to W1 webhook (forbidden in this audit).
- OpenRouter latency, cost, or model output quality on staging payloads.
- Exact byte size of success responses vs `VIVIDAI_CALLBACK_MAX_BYTES` (sync path may bypass callback size limit — confirm in implementation).
- n8n credential value rotation state vs Laravel token.
- Whether production PHP-FPM currently runs `config:cache`.
- Coolify **.env file** keys vs runtime `config()` for staging (tinker used as source of truth).
- End-user marketing / SaaS UI calling `design-generations` (API-only readiness).

---

## 12. Files inspected

**Laravel**

- `laravel/app/Providers/AppServiceProvider.php`
- `laravel/app/Support/DesignGenerationService.php`
- `laravel/app/Support/F1MockDispatcher.php`
- `laravel/app/Support/DesignAgent/HttpDesignAgentClient.php`
- `laravel/app/Support/DesignAgent/DesignAgentClient.php`
- `laravel/app/Support/DesignAgent/DesignInvokeStub.php`
- `laravel/app/Support/DesignAgent/UnknownDesignInvokeStub.php`
- `laravel/app/Support/DesignAgent/InvokeClassification.php`
- `laravel/app/Http/Controllers/Api/DesignGenerationController.php`
- `laravel/routes/api.php`
- `laravel/config/services.php`
- `laravel/.env.example`
- `laravel/tests/Feature/DesignGenerationTest.php`
- `laravel/tests/Feature/F1MockLifecycleTest.php`
- `laravel/app/Support/DesignCallbackRules.php` (callback contract reference)
- `laravel/app/Support/DesignCallbackStore.php` (SiteSpec persistence reference)

**Docs**

- `docs/WORKFLOW-FREE-PLAN-TO-WEBSITE.md`
- `docs/f1-dan-ujian-staging-2026-11-22.md`
- `docs/foundation-identity/I3-PRODUCTION-EXECUTION-2026-12-08.md`

**n8n**

- Workflow **`fg1kGKB6ciYADxu9`** via MCP `get_workflow_details` (2026-12-08)

**Infrastructure (read-only)**

- Staging + production `php artisan tinker` config presence checks (2026-12-08)

---

## 13. Await review (audit snapshot — unchanged)

Stop here per original I4 read-only scope. **No staging or production integration tests were executed** as part of the audit phase.

---

## 14. Implementation status (2026-12-08, Laravel only)

**Branch:** `cursor/i4-w1-sync-integration-ca66`  
**Scope delivered:** HTTP-backed invoke stub, synchronous SiteSpec persistence, `sync_completed` API classification, automated tests (`Http::fake()` only). **No** live W1 calls, env changes, or deploys.

| Audit finding | Implementation |
|---------------|----------------|
| B1 Stub only | `HttpDesignInvokeStub` + `DesignAgentInvokeConfiguration::isForwardingEnabled()` gates binding |
| B2/B3 Async-only F1 | `InvokeClassification::SYNC_COMPLETED` + `DesignSyncInvokeApplier` + `F1MockDispatcher::syncCompleted()` |
| B4 Empty env | **Still required on hosts** — behaviour unchanged until owner sets vars |
| B7 No HTTP tests | `DesignAgentSyncInvokeTest`, `HttpDesignInvokeStubTest` |

### 14.1 Synchronous API response (new)

| `delivery_classification` | HTTP | `applied` | `status` (generation) | Meaning |
|-----------------------------|------|-----------|-------------------------|---------|
| `sync_completed` | **200** | **true** | `completed` | W1 returned valid SiteSpec on the same request |
| `accepted_202` | **202** | false | `accepted` | Unchanged async stub / W2 path |
| `rejected_400` | **400** | — | `failed` | W1 `invalid_input` |
| `rejected_other` | **200** | false | `invoking` | Auth/5xx/non-200 HTTP from agent |
| `unknown` | **200** | false | `invoking` / `ambiguous` | Transport failure or unparseable / invalid agent body |

### 14.2 Timeout and sync response size (Guru review)

See **`docs/operations/I4-W1-SYNC-HTTP-LIMITS-2026-12-08.md`** for the full stack relationship (Laravel client, PHP-FPM, proxy, n8n ~3 min W1).

- Default **`VIVIDAI_DESIGN_AGENT_TIMEOUT=120`** unchanged (below documented W1 duration until infra is confirmed).
- **`VIVIDAI_DESIGN_AGENT_MAX_RESPONSE_BYTES`** guards sync invoke raw bodies; **`VIVIDAI_CALLBACK_MAX_BYTES`** does not apply to invoke.
- Oversized bodies → `unknown`, never `sync_completed`.

### 14.3 Staging authorization verdict (post-implementation)

| Verdict | **READY FOR STAGING AUTHORIZATION** (code + unit/feature tests) |
|---------|------------------------------------------------------------------|
| Caveats | Owner must set `VIVIDAI_DESIGN_AGENT_*` on staging, pair header/token with n8n **Header Auth account**, then run authorized live W1 smoke (out of scope for this commit). |

### 14.4 Files added/changed (implementation)

- `laravel/app/Support/DesignAgent/DesignAgentInvokeConfiguration.php`
- `laravel/app/Support/DesignAgent/DesignAgentSyncResponseRules.php`
- `laravel/app/Support/DesignAgent/DesignAgentSyncSuccess.php`
- `laravel/app/Support/DesignAgent/DesignAgentSyncSemanticGate.php`
- `laravel/app/Support/DesignAgent/DesignAgentSyncPayloadHasher.php`
- `laravel/app/Support/DesignAgent/HttpDesignInvokeStub.php`
- `laravel/app/Support/DesignSyncInvokeApplier.php`
- `laravel/app/Support/DesignAgent/InvokeClassification.php`
- `laravel/app/Support/DesignAgent/HttpDesignAgentClient.php`
- `laravel/app/Support/F1MockDispatcher.php`
- `laravel/app/Providers/AppServiceProvider.php`
- `laravel/tests/Feature/DesignAgentSyncInvokeTest.php`
- `laravel/tests/Unit/HttpDesignInvokeStubTest.php`
- `laravel/tests/Concerns/InteractsWithW1SyncAgent.php`