# I4.10 — Gate 2 readiness assessment (read-only)

**Date:** 9 December 2026 (Asia/Kuala_Lumpur)  
**Repository:** `khairul-haizam/vividworks-site` (`main` @ `327e9e0a77205d97b24b00e53939060ca76245c1`)  
**Authority:** [I4.10B production deploy & timeout runbook](./I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md) §G  
**This document is an assessment only — not execution authorization.**

---

## Executive verdict

**READY WITH CONDITIONS**

Gate 1 prerequisites (I4 code on vm100, production timeout stack, health, I3 acceptance, forwarding off) are **satisfied** per I4.10C / I4.10C.1 evidence. Gate 2 **may proceed** only after explicit owner authorization and satisfying the **conditions** in §10. **Gate 3** remains a **separate** gate with its own authorization for one controlled production W1/OpenRouter request.

---

## 1. Gate 2 scope and acceptance criteria (canonical)

From [I4.10B §G](./I4-10B-PRODUCTION-DEPLOY-TIMEOUT-RUNBOOK-2026-12-08.md):

| Item | Requirement |
|------|-------------|
| **Scope** | Set the three production environment variables: `VIVIDAI_DESIGN_AGENT_URL`, `VIVIDAI_DESIGN_AGENT_HEADER`, `VIVIDAI_DESIGN_AGENT_TOKEN` (paired with n8n Header Auth on W1); reload PHP-FPM so Laravel reads `.env` |
| **Allowed verification** | Config-level `DesignAgentInvokeConfiguration::isForwardingEnabled()` → **true**; resolved stub → `HttpDesignInvokeStub` |
| **Explicitly out of scope** | **No** `POST /api/ai/design-generations` until **Gate 3** |
| **Must preserve** | `VIVIDAI_CALLBACK_TOKEN`, `VIVIDAI_CALLBACK_URL`, unrelated production `.env`; W2 **inactive** |

**Expected non-secret values (mirror staging I4.9C):**

| Variable | Expected value (non-secret) |
|----------|---------------------------|
| `VIVIDAI_DESIGN_AGENT_URL` | `https://n8n.vividai.my/webhook/vividai/design-agent` |
| `VIVIDAI_DESIGN_AGENT_HEADER` | `X-VividAI-Key` |
| `VIVIDAI_DESIGN_AGENT_TOKEN` | **SET** (value from n8n credential — never logged) |

`VIVIDAI_DESIGN_AGENT_TIMEOUT` should remain **360** (already set at Gate 1 / C.1).

---

## 2. Production code and timeout prerequisites

| Prerequisite | Status | Evidence |
|--------------|--------|----------|
| Deployed commit ≥ I4 merge `3078ae1` | **Met** | `327e9e0` on vm100; `DEPLOYED_COMMIT.txt` |
| I4 classes + `AppServiceProvider` gate | **Met** | Repo tree + I4.10C deploy |
| `HttpDesignInvokeStub.php` present | **Met** | I4.10C |
| Migrations **12/12** (no new migrate in Gate 1) | **Met** | I4.10C |
| Laravel timeout **360 s** | **Met** | `.env` + `DesignAgentHttpLimits` |
| PHP **540** / FPM **630** / nginx **720s** | **Met** | I4.10C.1 **PASS** |
| `GET /api/health` **200** | **Met** | I4.10C / C.1 |
| I3 B1–B6 production | **Met** | I4.10C (B5 `unknown`, forwarding off) |
| W1 OpenRouter **270 s** on n8n | **Assumed** | I4.9B (not re-audited in this task) |

**Conclusion:** Technical **Gate 1 + timeout** prerequisites for Gate 2 are **satisfied**.

---

## 3. Forwarding configuration without unrelated `.env` changes

Gate 2 should touch **only**:

- `VIVIDAI_DESIGN_AGENT_URL`
- `VIVIDAI_DESIGN_AGENT_HEADER`
- `VIVIDAI_DESIGN_AGENT_TOKEN`

Plus operational steps: backup `.env`, `php artisan config:clear` (if config cached), **`setfacl` or `chgrp www-data`** so FPM can read `.env`, `systemctl reload php8.4-fpm`.

**Do not modify:** `VIVIDAI_CALLBACK_*`, database URLs, `APP_*`, or other keys. Runbook §F.2 covers rollback of forwarding keys only.

**Repository contract:** `DesignAgentInvokeConfiguration::isForwardingEnabled()` requires **all three** URL, header name, and token non-empty ([`DesignAgentInvokeConfiguration.php`](../../laravel/app/Support/DesignAgent/DesignAgentInvokeConfiguration.php)).

---

## 4. Configuring W1 credential without exposing secrets

Follow staging pattern ([I4-W1 staging runbook §2–§4](./I4-W1-STAGING-RUNBOOK.md)):

1. **Source of truth:** n8n W1 webhook Header Auth credential paired with `X-VividAI-Key` (workflow `fg1kGKB6ciYADxu9`) — value copied **only** on-server into `.env`, not chat/tickets/git.
2. **Apply:** Owner or operator edits `/var/www/vividworks-api/.env` via SSH; optional timestamped `.env` backup first (Gate 1 backup pattern).
3. **Verification prints SET/EMPTY only** — use tinker loop from staging runbook §3 on vm100 (no `echo` of token).
4. **Prohibited:** Committing `.env`, logging Coolify/n8n credential screens, agent echo of `config('services.vividai.design_agent_token')` in reports.

Staging I4.9C proves the **pairing works**; production Gate 2 copies **names and presence**, not a new credential design.

---

## 5. Verify forwarding gate without design-generation POST

Authorized **Gate 2** acceptance (no W1 HTTP from Laravel):

```bash
cd /var/www/vividworks-api
php artisan config:clear   # if config was cached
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
echo "timeout=" . App\Support\DesignAgent\DesignAgentHttpLimits::timeoutSeconds() . PHP_EOL;
echo "forwarding=" . (App\Support\DesignAgent\DesignAgentInvokeConfiguration::isForwardingEnabled() ? "ON" : "OFF") . PHP_EOL;
echo "stub=" . get_class(app(App\Support\DesignAgent\DesignInvokeStub::class)) . PHP_EOL;
'
```

**Pass:** URL, header, token **SET**; timeout **360**; `forwarding=ON`; stub class **`HttpDesignInvokeStub`**.

**Also:** `GET /api/health` → **200**; re-check I3 **B1** → **401** (no regression).

**Do not** run B5 expecting `sync_completed` in Gate 2 — that is Gate 3 scope.

---

## 6. Backup, rollback, and operational preconditions

| Topic | Assessment |
|-------|------------|
| Pre-Gate 2 `.env` backup | **Recommended** — copy `.env` to timestamped path under `~/backups/vividworks-production/` |
| Code rollback | Gate 1 `laravel-tree.tgz` + prior `.env` (deploy-user backup from I4.10C) |
| Hub DB dump | **Not required** for config-only Gate 2 (no migrate) |
| Gate 2 rollback | Clear the three `VIVIDAI_DESIGN_AGENT_*` forward keys; reload FPM; expect `UnknownDesignInvokeStub` (I4.10B §F.2) |
| `.env` FPM readability | **Condition** — repeat ACL or `chown deploy:www-data` after `.env` edit (I4.10C incident) |

---

## 7. Missing I4.10C backup warning (I4.10C.1 script)

The privileged-user apply script warned the **expected prior I4.10C backup path was missing** from the privileged account’s view of deploy-user home. **Impact on Gate 2:**

- **Does not block** setting forwarding env vars (Gate 2 is `.env` + FPM reload).
- **Conditions rollback confidence:** Operators should **confirm** deploy-user Gate 1 backup exists (`pre-i4-10c-gate1-20261208T160616Z`) and privileged-user host-timeout backup exists (`host-timeout-20261208T224754Z`) before Gate 2.
- **Does not** imply Central PG hub backup absence — hub dump provenance is **separate** (I4.10C report; not re-verified here).

---

## 8. Issues that could block Gate 2

| Issue | Blocks Gate 2? |
|-------|----------------|
| Gate 1 incomplete | **Would block** — **not** the case (C.1 PASS) |
| Timeouts not aligned | **Would block** — **resolved** (C.1) |
| Cloudflare orange-cloud on API without long read timeout | **Would block Gate 3**, not Gate 2 config — **currently DNS-only** (I4.10B.1) |
| W2 activated | **Would block** sync path policy — **W2 inactive** (v1.9) |
| Missing explicit owner Gate 2 authorization | **Blocks execution** — assessment does not grant it |
| Cannot read `.env` from FPM after edit | **Would break runtime** — mitigate with ACL/chgrp |

**No technical blocker** identified that prevents Gate 2 **configuration** once owner authorizes.

---

## 9. Owner approval required before execution

1. **Written or explicit Gate 2 authorization** (separate from Gate 1 and Gate 3).
2. Confirmation **W2 remains inactive** and **no Gate 3** test in the same maintenance window unless separately authorized.
3. Operator access to set `.env` on vm100 (privileged account or sudo) and reload **php8.4-fpm** (deploy user has passwordless reload only — **nginx reload not required** for Gate 2).
4. Acknowledgment that enabling forwarding **enables outbound W1 HTTP** on the next design-generation request — Gate 2 alone does not authorize that request.

---

## 10. Gate 3 (separate)

| Item | Requirement |
|------|-------------|
| Authorization | **Distinct** owner approval for **one** controlled `POST /api/ai/design-generations` on production |
| OpenRouter | **One** billable path through W1 — mirror I4.9D evidence rules |
| Prohibited | Second request, retry, W2 activation, unrelated prod changes |

**I4.10C.1 PASS does not authorize Gate 3.**

---

## 11. Conditions summary (for READY WITH CONDITIONS)

1. Explicit **Gate 2** owner authorization (this assessment is not authorization).
2. Confirm **backup inventory** (deploy Gate 1 + privileged-user host-timeout) before editing `.env`.
3. Apply **`.env` FPM readability** after forward keys are set.
4. Keep **`api.vividworks.my` DNS-only** until Cloudflare long-proxy policy is documented (Gate 3 risk).
5. Optional: read-only n8n check that W1 header name remains **`X-VividAI-Key`** before copying token.

---

## 12. Scope attestation

This task performed **documentation and repository/read-only assessment only**. **No** production or staging mutation, **no** `.env` edits, **no** forwarding URL/header/token set, **no** W1/OpenRouter invocation, **no** W2 activation, **no** DNS/Cloudflare/database/migration/service changes, **no** production design-generation POST.