# VividWorks — Post–Gate 3 production assurance (Phase 1)

**Report ID:** `VIVIDWORKS-POST-GATE3-PRODUCTION-ASSURANCE-REPORT`  
**Task:** I4 Post-Gate 3 Operational Reconciliation — **Phase 1 (read-only)**  
**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site`  
**Production API:** `https://api.vividworks.my` (vm100, `/var/www/vividworks-api`)

**Attestation:** This Phase 1 pass did **not** modify production configuration, invoke paid models, change Sanctum tokens, deploy code, or mutate databases. Production checks used **read-only** SSH metadata queries and **unauthenticated** HTTP probes only.

---

## 1. Executive summary

Gate **3** production acceptance remains **valid as historical evidence** for exactly one controlled W1 sync request (`request_id` `i4-3prod-20261209T012058Z`, documented in [I4.17](./I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md)). **Current live production** is **not** equivalent to the I4.17 checkpoint: **Gate 2 rollback** has been executed and **W1 forwarding is OFF** (`UnknownDesignInvokeStub`).

| Lens | Summary |
|------|---------|
| **Governance** | PMR **v1.11** is **ACCEPTED** and correctly records Gate 1–3 and I4.17/I4.18 **at acceptance time**. It still describes **forwarding ON** as the latest recorded posture and states I4.17 was **not pushed** at I4.18 close — both are **stale vs `origin/main` after PR #52** and vs **live vm100 after rollback**. |
| **Invocation** | **VERIFIED:** No outbound W1 HTTP while the three design-agent env vars are empty; only `HttpDesignInvokeStub` calls `HttpDesignAgentClient::send()`. |
| **Authenticated OFF-mode** | **VERIFIED (code + tests):** Valid Sanctum users may still `POST /api/ai/design-generations`; persistence runs, stub returns `unknown`, HTTP **200** with `delivery_classification=unknown` — **no** OpenRouter path. |
| **Sanctum** | **VERIFIED (prod metadata):** **11** tokens; **0** Gate-3-named devices; **8** rows with `last_used_at` set. **VERIFIED (code):** No Sanctum **abilities** enforcement on design-gen; project ownership enforced when `project_id` present. |
| **Callback** | **VERIFIED:** Inbound `POST /api/ai/design-callback` is implemented; auth uses `VIVIDAI_CALLBACK_TOKEN` only. **`VIVIDAI_CALLBACK_URL` does not exist in Laravel** — empty “callback URL” in ops notes is a **documentation artifact**, not a runtime outbound setting. |
| **Rollback evidence in git** | **NOT VERIFIED** — no in-repo ops record for Gate 2 rollback; **VERIFIED** on-server backup directory `pre-gate2-rollback-20261209T023218Z`. |

**Recommended next implementation milestone (owner review, Phase 2+):** Publish an **operational reconciliation addendum** (PMR supplement or new ops doc I4.x) recording rollback timestamp, live posture **OFF**, and governance index pointer — **without** editing immutable PMR v1.9/v1.10 or rewriting I4.17 historical sections.

---

## 2. Repository and governance findings

### 2.1 Git state at audit time

| Item | Finding | Tag |
|------|---------|-----|
| Local default branch | `main` @ `dd82d8772bc06eb25e025a801f68b7c751163f8e` (matches `origin/main` after fetch) | **VERIFIED** |
| Agent checkout used for inspection | Also on `main` after sync; prior work lived on `cursor/i4-18-gate3-acceptance-2289` (merged) | **VERIFIED** |
| Working tree | Clean aside from untracked local artifacts (W1 pipeline script, governance PDF export) — **not** part of canonical remote | **VERIFIED** |
| Unpushed acceptance docs | **None** on `origin/main` — I4.17 + PMR v1.11 merged via PR **#52** | **VERIFIED** |

### 2.2 PMR v1.11 acceptance representation

| Question | Answer | Tag |
|----------|--------|-----|
| Is v1.11 **ACCEPTED** in repo? | Yes — [`docs/governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md`](../governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md), indexed in [`docs/governance/README.md`](../governance/README.md) | **VERIFIED** |
| Does v1.11 correctly describe Gate 3 test? | Yes — references I4.17, single controlled POST, PASS | **VERIFIED** |
| Does v1.11 imply **current** forwarding ON? | Yes — tables in §3.5, §5–§6, §8 state **ON** / `HttpDesignInvokeStub` at latest checkpoint | **VERIFIED** (historical snapshot) |
| Should v1.11 be edited post-acceptance? | **REQUIRES OWNER DECISION** — README says v1.11 is canonical for milestone tracking; rollback is **post-acceptance ops** | **REQUIRES OWNER DECISION** |

### 2.3 Documents implying forwarding still ON (without rollback caveat)

| Document | Issue | Tag |
|----------|-------|-----|
| [PMR v1.11](../governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md) | “Production forwarding **ON**” as last recorded posture; risk callout for paid invokes | **VERIFIED** — accurate **at I4.17**, **stale for live** |
| [I4.17 §3, §10](./I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md) | Baseline **ON** at verification; §10 warns new invokes may call W1 | **VERIFIED** — **must remain** as acceptance-time snapshot |
| [I4.10B §H.1](./I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) | Still lists Gate 2 **NOT APPLIED** / Gate 3 **NOT AUTHORIZED** | **VERIFIED** — planning snapshot; superseded by PMR v1.11 for gates |
| [I4.10 Gate 2 readiness](./I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md) | Pre-enablement checklist | **VERIFIED** — still valid as procedure reference |

**No document in `origin/main` records Gate 2 rollback** | Gap | **VERIFIED** |

### 2.4 PMR v1.11 internal staleness (post-merge)

| Text in v1.11 §3.6 | Reality on `origin/main` | Tag |
|--------------------|---------------------------|-----|
| I4.17 doc “**not pushed** at I4.18 close” | Merged in PR #52 | **VERIFIED** stale wording |

**Correction approach:** **Do not** rewrite accepted PMR body for I4.18 push status — add **supplement** or **v1.12** pointer per owner policy (**REQUIRES OWNER DECISION**).

### 2.5 Historical immutability

| Record | Edited during this audit? | Tag |
|--------|---------------------------|-----|
| PMR v1.9 / v1.10 | No | **VERIFIED** |
| I4.17 acceptance narrative | No | **VERIFIED** |

---

## 3. Invocation architecture findings

### 3.1 Configuration gate

Class: `App\Support\DesignAgent\DesignAgentInvokeConfiguration`  
Method: `isForwardingEnabled()` — returns true **only if** URL, header, and token are all non-empty (`trim` on URL/header).

Config keys: `laravel/config/services.php` → `services.vividai.design_agent_{url,header,token,timeout}`.

### 3.2 Service provider binding

File: `laravel/app/Providers/AppServiceProvider.php`  
Interface: `App\Support\DesignAgent\DesignInvokeStub`

- Forwarding enabled → `HttpDesignInvokeStub`
- Otherwise → `UnknownDesignInvokeStub`

`DesignAgentClient` is always bound to `HttpDesignAgentClient`, but **only** `HttpDesignInvokeStub::classify()` invokes `send()`.

### 3.3 Stub behaviour

| Class | Outbound HTTP | Tag |
|-------|---------------|-----|
| `UnknownDesignInvokeStub` | None — returns `InvokeClassification::unknown()` | **VERIFIED** |
| `HttpDesignInvokeStub` | `HttpDesignAgentClient::send($payload)` | **VERIFIED** |

`HttpDesignAgentClient::send()` throws if URL empty (**VERIFIED**) — unreachable in OFF mode because stub binding prevents construction path from `DesignGenerationService`.

### 3.4 Alternative W1 paths

| Path | Finding | Tag |
|------|---------|-----|
| Direct `HttpDesignAgentClient` usage elsewhere in `app/` | **None** found (grep `DesignAgentClient`, `->send(`) | **VERIFIED** |
| n8n → Laravel callback completing async W1 | Inbound only; does not enable Laravel→W1 forward | **VERIFIED** |
| W2 workflow | Documented **inactive** at Gate 3; not re-audited live in Phase 1 | **ASSUMPTION** (unchanged unless owner reports otherwise) |

### 3.5 Request pipeline

| Step | Component | Tag |
|------|-----------|-----|
| Route | `POST /api/ai/design-generations` → `DesignGenerationController` | **VERIFIED** — `laravel/routes/api.php` |
| Middleware | `auth:sanctum`, `verified`, `throttle:12,1` | **VERIFIED** |
| Authorization | `ProjectAuthorizer::assertUserOwnsProjectId` when `project_id` non-empty | **VERIFIED** |
| Service | `DesignGenerationService::generate()` — DB persist **before** `$this->stub->classify()` | **VERIFIED** |
| Exception from stub | Caught `Throwable` → `report()` → `F1MockDispatcher::recordUnknown()` | **VERIFIED** |

### 3.6 API error surface

| Condition | Typical response | Internal leak? | Tag |
|-----------|------------------|----------------|-----|
| No / invalid Sanctum | **401** | No | **VERIFIED** (external probe) |
| Unverified email | **403** (framework) | No | **ASSUMPTION** (Laravel `verified` middleware) |
| Wrong project | **403** `project_forbidden` | No | **VERIFIED** (controller + `ProjectAuthorizer`) |
| Invalid JSON / validation | **422** structured `errors` | No | **VERIFIED** (controller + service) |
| Callback failures | **500** generic; logs exception **class** only | No token/message in JSON | **VERIFIED** (`DesignCallbackController`) |

### 3.7 Automated test evidence (not executed on agent VM — vendor missing)

| Test | What it proves | Tag |
|------|----------------|-----|
| `DesignAgentSyncInvokeTest::test_missing_configuration_keeps_unknown_design_invoke_stub` | Empty trio → `UnknownDesignInvokeStub` | **VERIFIED** (source) |
| `DesignAgentSyncInvokeTest::test_partial_configuration_does_not_enable_forwarding` | Partial env → still unknown stub | **VERIFIED** (source) |
| `F1MockLifecycleTest` / `DesignGenerationTest::test_stub_failure_after_commit_stays_unknown_and_keeps_the_attempt` | `delivery_classification=unknown`, DB rows created | **VERIFIED** (source) |

PHPUnit was **not run** in Cloud Agent workspace (`vendor/` absent). **REQUIRES OWNER DECISION** whether CI `marketing-verify` / Laravel test job is separate.

---

## 4. Authenticated endpoint OFF-mode behaviour

When forwarding is **OFF** (`UnknownDesignInvokeStub`):

1. Authenticated, verified client with valid payload passes validation and **creates** `generations`, `generation_attempts`, `generation_outbox`, `generation_contexts` rows.
2. Stub classifies as **unknown**.
3. `F1MockDispatcher::unknown()` sets generation `invoking`, attempt `ambiguous`, outbox `unknown`.
4. HTTP **200** JSON includes `received: true`, `applied: false`, `delivery_classification: unknown` (see `F1MockDispatcher` private `unknown()`).

**Operational implication:** Authenticated traffic can still create **persistent F1 state** and audit noise **without** W1 cost. This is **by design** (F1 mock lifecycle), not a forwarding leak.

**Production authenticated OFF-mode HTTP test:** **NOT VERIFIED** in Phase 1 (would require a bearer token → prohibited).

---

## 5. Sanctum inventory findings

### 5.1 Schema and application use

Migration: `laravel/database/migrations/2026_11_27_130200_create_personal_access_tokens_table.php` — columns include `abilities`, `last_used_at`.

Login minting: `LoginController` → `$user->createToken($device)` — **no** custom abilities array (**VERIFIED**).

**Abilities enforcement:** No `tokenCan()` / ability checks on design-generation route (**VERIFIED** grep). Any valid session token for a verified user may hit the endpoint subject to throttle and project rules.

### 5.2 Production metadata (read-only, 9 Dec 2026 ~10:45 MYT)

| Metric | Value | Tag |
|--------|-------|-----|
| `personal_access_tokens` count | **11** | **VERIFIED** |
| Name like `i4-gate3%` | **0** | **VERIFIED** |
| Rows with `last_used_at` not null | **8** | **VERIFIED** |
| Plaintext token export | **Not performed** | **VERIFIED** |

### 5.3 Existing inventory report in repo

Dedicated production Sanctum inventory report: **NOT VERIFIED** (none found under `docs/operations`).

Gate 3 token revocation: documented in I4.17 §9 / PMR v1.11 §3.6 (**VERIFIED**).

**Unused token identification:** Possible via DB (`last_used_at`, `name`, `created_at`) — **REQUIRES OWNER DECISION** for Phase 2 hygiene task; **not** executed here.

---

## 6. Callback implementation findings

### 6.1 `VIVIDAI_CALLBACK_URL`

**NOT VERIFIED** in application code — grep across repository shows **zero** Laravel references. Gate 2 readiness doc mentions preserving `VIVIDAI_CALLBACK_URL` in `.env` as ops convention; it is **not** read by `config/services.php`.

**Tag:** **VERIFIED** — Laravel callback path does not depend on CALLBACK_URL.

### 6.2 Inbound callback route

| Item | Detail | Tag |
|------|--------|-----|
| Route | `POST /api/ai/design-callback` | **VERIFIED** |
| Auth | `AuthenticateDesignCallback` — header `X-VividAI-Callback-Token` vs `config('services.vividai.callback_token')` | **VERIFIED** |
| Empty server token | **401** `Invalid callback credentials` | **VERIFIED** (middleware) |
| Processing | `DesignCallbackProcessor`, idempotency via `callback_id` / hashes (`CallbackInbox`, `DesignCallbackStore`) | **VERIFIED** (source) |

### 6.3 Operational posture: CALLBACK_TOKEN SET, “URL” empty

| Interpretation | Tag |
|----------------|-----|
| Laravel **accepts** authenticated callbacks when token matches | **VERIFIED** (if n8n/W2 posts to public API URL) |
| Empty CALLBACK_URL env | **No effect** on Laravel runtime | **VERIFIED** |
| Async W1 product path (W2) | Documented **inactive** at Gate 3; sync Gate 3 did not need callback | **VERIFIED** (I4.17 §12) |

**Implication:** Token-without-URL on vm100 is **not** a partial Laravel implementation; it may indicate **prepared callback auth** for a future async path or stale `.env` key. **REQUIRES OWNER DECISION** whether to document as intentional or remove unused key during a **separate** authorized `.env` maintenance (not Phase 1).

---

## 7. Production state reconciliation

### 7.1 Three timelines (must not conflate)

| Timeline | Forwarding | Stub | Evidence |
|----------|------------|------|----------|
| **A. Historical Gate 3 acceptance (I4.17)** | **ON** | `HttpDesignInvokeStub` | [I4.17](./I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md), PMR v1.11 §3.4–3.5 |
| **B. Gate 2 rollback event** | Cleared trio | Target **OFF** | Owner-confirmed + on-server backup `pre-gate2-rollback-20261209T023218Z` | **VERIFIED** backup path |
| **C. Current live (Phase 1 verify)** | **OFF** | `UnknownDesignInvokeStub` | SSH tinker + external health |

### 7.2 Current live verification (9 Dec 2026)

| Check | Result | Tag |
|-------|--------|-----|
| `GET /api/health` | **200** | **VERIFIED** |
| `POST /api/ai/design-generations` (no auth) | **401** | **VERIFIED** |
| `cfg_design_agent_*` | **EMPTY** | **VERIFIED** |
| `timeout` | **360** | **VERIFIED** |
| `cfg_callback_token` | **SET** (no value disclosed) | **VERIFIED** |
| Deployed commit on vm100 | Not exposed via git in app dir; **ASSUMPTION** still `327e9e0…` per Gate 1 unless redeploy occurred | **ASSUMPTION** (docs-only merge after Gate 1) |

### 7.3 Owner-confirmed state vs audit

Owner-provided live state matches Phase 1 vm100 read-only probe (**VERIFIED**).

---

## 8. P0 / P1 / P2 findings

### P0 — immediate assurance

| ID | Finding | Tag |
|----|---------|-----|
| P0-1 | W1 forwarding **OFF** on production; no paid forward path via design-agent env trio | **VERIFIED** |
| P0-2 | Gate 3 acceptance evidence intact and **immutable** in I4.17 | **VERIFIED** |

### P1 — governance / ops clarity

| ID | Finding | Tag |
|----|---------|-----|
| P1-1 | No in-repo **Gate 2 rollback** ops record (only agent artifact + server backup) | **VERIFIED** |
| P1-2 | PMR v1.11 reads as if production might still forward / I4.17 unpublished | **VERIFIED** stale vs live + main |
| P1-3 | I4.17 §10 correctly warned forwarding ON — rollback addressed risk **outside** that doc | **VERIFIED** |

### P2 — hygiene / product completion

| ID | Finding | Tag |
|----|---------|-----|
| P2-1 | 11 Sanctum tokens; no ability scoping on design-gen | **VERIFIED** |
| P2-2 | OFF-mode authenticated calls still create DB lifecycle rows (`unknown`) | **VERIFIED** (code) |
| P2-3 | `VIVIDAI_CALLBACK_URL` not implemented; token set may confuse operators | **VERIFIED** |
| P2-4 | I4.10B §H.1 gate table outdated | **VERIFIED** low priority |

---

## 9. Outstanding documentation corrections (proposed, not applied)

| Action | Rationale | Tag |
|--------|-----------|-----|
| Add **`I4.26` (or similar) Gate 2 rollback ops record** with UTC/MYT timestamp, backup path pattern, verification checklist (no secrets) | Closes P1-1 | **REQUIRES OWNER DECISION** |
| Add **`POST-GATE3-OPERATIONAL-RECONCILIATION`** pointer in `docs/governance/README.md` | Live posture **OFF** without editing PMR v1.11 acceptance snapshot | **REQUIRES OWNER DECISION** |
| PMR **v1.12** or accepted **supplement** listing “post-v1.11 rollback” | Auditors see accepted milestone + subsequent ops event | **REQUIRES OWNER DECISION** |
| Footnote in I4.17 §10: “Addressed by rollback on 9 Dec 2026 — see I4.26” | Links historical warning to current state **without** rewriting §3 baseline | **REQUIRES OWNER DECISION** |
| Do **not** edit PMR v1.9/v1.10; do **not** alter I4.17 acceptance metrics | Immutable history | **VERIFIED** policy |

---

## 10. Recommended next implementation milestone

**Proposed ID:** **I4 Post-Gate 3 Phase 2 — Operational reconciliation (documentation + owner decisions)**

Scope (after owner review of this report):

1. **Authorize** commit of rollback ops record + governance index update (docs only).
2. **Owner decision:** Sanctum token inventory / revocation policy (11 tokens).
3. **Owner decision:** When to re-enable Gate 2 (use [I4.10B §F.2](./I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) + Gate 2 readiness checklist).
4. **Owner decision:** W2 / callback product path vs sync-only production policy.

**Explicitly out of scope until authorized:** production `.env` changes, authenticated design-gen tests on prod, n8n changes.

---

## 11. Files and artifacts inspected

### Repository (representative)

- `docs/governance/README.md`
- `docs/governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.11-2026-12-09.md`
- `docs/governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md` (immutability check)
- `docs/operations/I4.17-POST-GATE3-PRODUCTION-ACCEPTANCE.md`
- `docs/operations/I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md`
- `docs/operations/I4-10-GATE-2-READINESS-ASSESSMENT-2026-12-09.md`
- `laravel/app/Providers/AppServiceProvider.php`
- `laravel/app/Support/DesignAgent/DesignAgentInvokeConfiguration.php`
- `laravel/app/Support/DesignAgent/UnknownDesignInvokeStub.php`
- `laravel/app/Support/DesignAgent/HttpDesignInvokeStub.php`
- `laravel/app/Support/DesignAgent/HttpDesignAgentClient.php`
- `laravel/app/Support/DesignGenerationService.php`
- `laravel/app/Support/F1MockDispatcher.php`
- `laravel/app/Http/Controllers/Api/DesignGenerationController.php`
- `laravel/app/Http/Controllers/Api/DesignCallbackController.php`
- `laravel/app/Http/Middleware/AuthenticateDesignCallback.php`
- `laravel/app/Support/Identity/ProjectAuthorizer.php`
- `laravel/routes/api.php`
- `laravel/config/services.php`
- `laravel/tests/Feature/DesignAgentSyncInvokeTest.php`
- `laravel/tests/Feature/F1MockLifecycleTest.php`
- `laravel/tests/Feature/DesignGenerationTest.php`

### Production (read-only)

- HTTPS: `/api/health`, unauthenticated `POST /api/ai/design-generations`
- SSH: Laravel `tinker` aggregates (SET/EMPTY flags, counts); backup directory listing

### Agent artifacts (not in git)

- `/opt/cursor/artifacts/gate2-rollback-verification.txt` (prior rollback run)

---

## 12. Blockers

| Blocker | Notes |
|---------|-------|
| None for Phase 1 completion | Report deliverable satisfied |
| Phase 2 | **Blocked on owner review** of this report and explicit authorization per action |

---

## Document control

| Version | Date (MYT) | Author | Change |
|---------|------------|--------|--------|
| 1.0 | 2026-12-09 | Cursor Cloud Agent (I4 assurance Phase 1) | Initial read-only assurance report |