# W1-STG-DIAGNOSE — Staging generations `invoking` without SiteSpec

**Date (UTC):** 2026-12-11  
**Task:** W1-STG-DIAGNOSE (Task B)  
**Staging API:** `https://api-staging.vividworks.my` (Coolify app `vividworks-laravel-staging-api`)  
**W1:** n8n workflow `fg1kGKB6ciYADxu9` — **active**  
**W2:** `sdbCW1olkS0QeMFf` — **inactive** (expected)

---

## 1. Symptom

| Observation | Examples |
|-------------|----------|
| `POST /api/ai/design-generations` | HTTP **200**, `delivery_classification`: **`unknown`**, `status`: **`invoking`**, `attempt_status`: **`ambiguous`**, `has_sitespec`: **false** |
| DB | `generation_attempts.http_status` = **200**; `generation_outbox.delivery_classification` = **unknown** |
| STG-E2E-1 | `57acbc6b-11a5-461c-9868-7fced267b526` / `stg-e2e-1-20261211T062115Z` |
| SPA E2E | `d4a7c6f8-fd1b-48fb-bf56-64a09c87e281` / `spa-d1d05147-d34c-466a-9eb5-c8641b14d5e8` |

This is **not** “W1 never called” on current staging.

---

## 2. Configuration verified (staging)

| Check | Result |
|-------|--------|
| `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` | **SET** |
| `forwarding_enabled` | **yes** (`HttpDesignInvokeStub`) |
| `VIVIDAI_DESIGN_AGENT_TIMEOUT` | **360** s |
| `VIVIDAI_CALLBACK_TOKEN` | **SET** |
| PHP `max_execution_time` | **0** (unlimited) |
| PHP-FPM `request_terminate_timeout` | **630** s |
| nginx `fastcgi_read_timeout` | **720** s |
| W1 reachable from container | probe POST → HTTP **400** in **0.23** s (validation error; connectivity OK) |

---

## 3. Root cause (application logic) <!-- pragma: allowlist secret -->

**Surface 2 vs Surface 3 `active_templates` mismatch on synchronous W1 path.**

| Layer | `active_templates` |
|-------|-------------------|
| Outbound W1 payload (`generation_outbox.body`, `webhookBody`) | Full official catalogue (**Surface 2**) — `ActiveTemplateCatalogue::ids()` (6 templates) |
| Persisted `generation_contexts.active_templates` | **Surface 3** subset from `ProjectTemplatePolicy` (e.g. starter project → `["minimal-clean"]` only) |

W1 returns HTTP **200** with valid SiteSpec and may select any template from the **Surface 2** list (e.g. `food-restaurant`).

`DesignSyncInvokeApplier` then runs `DesignAgentSyncSemanticGate`, which validated SiteSpec only against **Surface 3** context → semantic rejection → applier returns `null` → `F1MockDispatcher` records **`unknown`** with **`http_status` 200** → parent stays **`invoking`**, no `sitespec` stored.

**Evidence (generation `d4a7c6f8-…`):**

```text
context_active_templates: ["minimal-clean"]
outbox_active_templates:  [minimal-clean, premium-luxury, modern-commerce, corporate-pro, food-restaurant, creative-tech]
W1 replay classification: sync_completed
semantic_errors (before fix): recommended_template_id / selected_template_id not in active_templates (food-restaurant)
```

Intentional async-era comment in tests: *“Surface 2 webhook remains full catalogue; surface 3 persisted separately.”* — correct for async + callback, **incompatible** with sync invoke completion unless semantic gate uses the invoke payload list.

---

## 4. Fix (PR branch `cursor/w1-stg-sync-semantic-fix-cb10`)

- `DesignAgentSyncSemanticGate::errors()` accepts optional **invoke** `active_templates` from the outbox body sent to W1.
- `DesignSyncInvokeApplier` passes `$outbox->body['active_templates']` when present.
- Regression test: W1 returns `food-restaurant` while context remains `["minimal-clean"]` → **`sync_completed`**.

**Not changed:** Outbound Surface 2 full catalogue (`test_outbound_webhook_retains_full_catalogue_surface2` unchanged). Async callback gate still uses stored context.

---

## 5. Deploy and verification (2026-12-11)

| Step | Result |
|------|--------|
| Merge | `main` **`01da9b7`** (PR [#67](https://cursor.com/codebase/khairul-haizam/vividworks-site/pull/67)) |
| Staging API deploy | Coolify app id **4** @ `01da9b7c943f77ae121c3ef3d6c9e2179efb6b59` |
| Live test | `w1-stg-sync-verify-20261211T135612Z.json` — **`pass: true`** |

Verification highlights:

- `POST /api/ai/design-generations` → **200**, `delivery_classification`: **`sync_completed`**, `status`: **`completed`**, `applied`: **true** (~10 s)
- `GET /api/generations/874685e4-…` → **200**, `has_sitespec`: **true**

Artifact: `/opt/cursor/artifacts/w1-stg-sync-verify-20261211T135612Z.json`

## 6. Existing stuck rows

Generations already marked `unknown` / `invoking` were **not** auto-repaired. **New** requests after `01da9b7` complete as above. Old rows need a **new** `request_id` or owner-approved reopen ops.

---

## 7. Recommended follow-up

1. Optional: re-run SPA wizard E2E to see `completed` / SiteSpec in UI banner.
2. Optional: metrics on `sync_invoke_rejected_semantic` audit events (if audit table enabled on env).
3. **SPA-PROJECT-LIST** / multi-project UX (Task C) independent.

---

## 7. W1 / n8n notes

- W1 executions may not appear in MCP search (`saveDataSuccessExecution: none`); use n8n UI execution list for wall-clock timing when needed.
- Replay of outbox payload to W1 completed in **~18–36** s with **3078** byte response (under `VIVIDAI_DESIGN_AGENT_MAX_RESPONSE_BYTES` 20480).