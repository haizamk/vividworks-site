# I3 — n8n / W1 / W2 workflow readiness (read-only)

**Date:** 8 December 2026 (MYT)  
**Authorization:** Read-only audit — no workflow edits or executions  
**n8n instance:** MCP `n8n-vividai` (workflows listed 8 Dec 2026)

---

## 1. Executive summary

| Area | Verdict |
|------|---------|
| n8n workflows calling `POST /api/ai/design-generations` | **None found** in the connected instance |
| W1 (sync Design Agent) | **Active**; receives webhook from **Laravel** (when configured), not the inverse |
| W2 (async) | **Inactive** (`active: false`); callback targets **staging** API |
| W1 → Laravel callback path | **Compatible** with current `AuthenticateDesignCallback` contract |
| Post-I3 impact on n8n | **Low** for published W1/W2 graphs; **high** for any **direct** HTTP clients of `design-generations` (not in n8n) |

---

## 2. Workflows inspected

| ID | Name | Active | Calls `design-generations`? | Notes |
|----|------|--------|-----------------------------|--------|
| `fg1kGKB6ciYADxu9` | VividAI - Design Agent | **true** | **No** | Webhook `vividai/design-agent`; OpenRouter + catalogue HTTP only |
| `sdbCW1olkS0QeMFf` | VividAI - Design Agent (Async) | **false** | **No** | Webhook `design-agent-async`; posts **`/api/ai/design-callback`** only |
| `1qYUZKux874l2yxL` | TEMP - Auth Probe | false | **No** | Header auth probe only |
| `EpoNrALDshpy2D0a` | My workflow | true | **No** | No `vividworks` / `design-generation` URLs in node graph |

Text search `design-generations`, `vividworks.my`, and `vividworks` over workflow inventory returned **no additional matches**.

---

## 3. `POST /api/ai/design-generations` callers

### 3.1 n8n (live configuration)

**No workflow** in the audited instance performs HTTP `POST` to `/api/ai/design-generations`.

F1 entry on the **Laravel** side: clients (apps, scripts, tests) call Laravel; Laravel may forward to n8n W1 via `VIVIDAI_DESIGN_AGENT_*` env ([`HttpDesignAgentClient`](../laravel/app/Support/DesignAgent/HttpDesignAgentClient.php), [`.env.example`](../laravel/.env.example)).

### 3.2 After I3

| Caller type | Bearer required? |
|-------------|------------------|
| Human / app → Laravel `design-generations` | **Yes** — `auth:sanctum` + `verified` + owned `project_id` when id present |
| n8n W1 webhook | **Unchanged** — still `X-VividAI-Key` on **n8n** ingress |
| n8n W2 | Does not call `design-generations` |

---

## 4. Identity and ownership in workflows

| Path | Identity model |
|------|----------------|
| Laravel → W1 | Service credentials (`VIVIDAI_DESIGN_AGENT_URL`, header + token); body carries `project_id`, `request_id`, package, etc. (unchanged shape) |
| W2 → Laravel callback | Machine auth `X-VividAI-Callback-Token`; body includes `project_id`, `request_id`, `job_id`, SiteSpec envelope |
| I3 ownership | Enforced in **Laravel** before `DesignGenerationService::generate()` — **not** in n8n nodes |

n8n does **not** hold Sanctum tokens in inspected workflows.

---

## 5. W1 callback / secret auth

| Check | Result |
|-------|--------|
| Laravel middleware | [`AuthenticateDesignCallback`](../laravel/app/Http/Middleware/AuthenticateDesignCallback.php) — `X-VividAI-Callback-Token` vs `VIVIDAI_CALLBACK_TOKEN` |
| W2 node “Send Result to Laravel” | HTTP POST + **httpHeaderAuth** credential `VividAI Laravel callback` (value **not** inspected) |
| Payload shape | `schema_version`, `status`, `project_id`, `request_id`, `job_id`, `sitespec` / `error` — matches repo F1 docs |
| I3 code change to callback route | **None** — still public route with token middleware |

**Compatibility:** **PASS** for minimum I3 (invoke gated; callback unchanged).

**Staging vs prod:** W2 **`Send Result to Laravel`** URL is **`https://api-staging.vividworks.my/api/ai/design-callback`** (verified in workflow export). If W2 were activated for production traffic without retargeting, callbacks would **not** hit prod — **BLOCKED** for prod async until URL/credential review.

---

## 6. W1 (sync) detail

| Item | Value |
|------|--------|
| Production webhook | `https://n8n.vividai.my/webhook/vividai/design-agent` |
| Auth | `X-VividAI-Key` (Header Auth) |
| Outbound HTTP | OpenRouter, media catalogue — **not** Laravel invoke |

Repo alignment: [WORKFLOW-FREE-PLAN-TO-WEBSITE.md](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md), [I3-N8N-AND-CALLBACK-BOUNDARY.md](../foundation-identity/I3-N8N-AND-CALLBACK-BOUNDARY.md).

---

## 7. W2 (async) status

| Item | Status |
|------|--------|
| Published | **No** (`active: false`, `activeVersionId: null`) |
| `Call Design Agent` → W1 | **Disabled** in graph |
| Runtime path today | Stub SiteSpec → callback to **staging** |
| Owner policy | Remain **OFF** until separate approval ([WORKFLOW doc §8](../WORKFLOW-FREE-PLAN-TO-WEBSITE.md)) |

**Verdict:** **INACTIVE / NOT PRODUCTION-READY** — documented and consistent with owner policy.

---

## 8. Workflows likely to fail after I3 **production** deploy

| Scenario | Fail mode | Severity |
|----------|-----------|----------|
| Anonymous or tokenless `POST /api/ai/design-generations` on prod | **401** / **403** (expected) | By design |
| Invoke with legacy `project_id` (no `projects` row) | **403** `project_forbidden` | Affects legacy F1 strings, not n8n graphs |
| Operator scripts / CI hitting prod F1 without Bearer | **401** | **NOT VERIFIED** — repo acceptance scripts use staging + tokens |
| W2 activated without staging→prod callback URL change | Callbacks to wrong host | **BLOCKED** if W2 toggled blindly |
| Laravel live W1 forward without env | Unchanged by I3 middleware | Pre-existing config risk |

No inspected n8n workflow **breaks solely** because I3 adds Sanctum to Laravel’s invoke endpoint.

---

## 9. NOT VERIFIED

| Item | Reason |
|------|--------|
| vm100 `VIVIDAI_DESIGN_AGENT_*` env values | No SSH read authorized this task |
| Production callback token parity with n8n credential | Secrets not inspected |
| Other n8n instances / folders outside MCP visibility | Single instance enumerated |
| End-to-end Laravel → W1 → callback on **production** | Not executed |

---

## 10. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | Read-only n8n audit for I3 gate |