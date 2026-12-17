# GOSME ACC — Phase K Internal Laravel Legacy Consumer Verification (E8)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E8** internal Laravel / PHP / Artisan legacy consumers |
| **Related** | E7 `GOSME-PHASE-K-API-COMPATIBILITY-LEGACY-CONSUMER-IMPACT-v1.0.md`, E1–E6 external inventory, `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.2 E8 |
| **Method** | Read-only repository ripgrep + limited SSH (no secrets, no business Artisan) |
| **E8 status** | **COMPLETE** (repo + partial live); **no internal non-HTTP caller** of L1/L2 found in scope |
| **Migration** | **Not authorized** |

### Finding classification (E8)

| Label | Meaning |
|-------|---------|
| **DIRECT INTERNAL CALLER** | PHP/Artisan/scheduler/queue invokes legacy L1/L2 HTTP or `listForLegacyToken` / legacy-token catalog upsert outside public HTTP controllers |
| **INDIRECT INTERNAL CALLER** | Internal code depends on legacy token config or inquiry/catalog data without calling L1/L2 routes |
| **DUPLICATE BUSINESS LOGIC** | Same domain service used by platform or tenant APIs (coexistence by design) |
| **DOCUMENTATION ONLY** | Comments, `.env.example`, tests docs — no runtime unless triggered |
| **NO CONSUMER FOUND** | Search negative in scope |
| **UNKNOWN** | Possible off-repo or host path not inspected |

**Discovery timestamp (UTC):** 2026-12-16.

---

## 1. Executive summary

Read-only inspection of the **Laravel application tree** and selective **preview VPS / vm100** SSH found **no** Artisan command, queue job, event listener, Laravel scheduler entry, or internal HTTP client that calls **`GET /api/inquiries` (L1)** or **`PUT /api/billing/sandbox-catalog/grow-monthly` (L2)** or their legacy-only service methods (`InquiryAdminService::listForLegacyToken`) outside the **two legacy HTTP controllers**.

Legacy L1/L2 remain **HTTP-only entry points** in this repository. Platform Admin and tenant billing paths **share** `InquiryAdminService` and `BillingCatalogService` via **duplicate business logic** (intentional dual surface), not via `ADMIN_TOKEN` internally.

| Area | Result |
|------|--------|
| `app/Jobs/`, `app/Listeners/`, `app/Events/` | **Absent** — **NO CONSUMER FOUND** |
| `routes/console.php` + `Schedule::` | **No** scheduler definitions — **NO CONSUMER FOUND** |
| Artisan commands | `gosme:platform-bootstrap-super-[REDACTED]` only — **NOT APPLICABLE** to L1/L2 |
| vm100 production container | `php artisan schedule:list` → **No scheduled tasks**; cron scripts use **health** / **publish smoke** (E5/E8 SSH) — **INACTIVE** for L1/L2 |
| Preview VPS | Empty crontab; no Coolify compose hits for `schedule:run` / `queue:work` in this pass |

**Config note:** Repository uses `config('services.[REDACTED].token')` ← `env('ADMIN_TOKEN')` in `laravel/config/services.php`. The string **`services.<vm100-deploy-ssh-user>.token`** does **not** appear — **NO CONSUMER FOUND** for that key name.

External operators and HTTP clients remain covered by **R-01–R-15** and E1–E6; E8 does **not** close unknown external rows.

---

## 2. Search methodology

### 2.1 Repository (read-only)

| Step | Scope |
|------|--------|
| S1 | Ripgrep `laravel/` for `ADMIN_TOKEN`, `services.[REDACTED].token`, `services.<vm100-deploy-ssh-user>.token` |
| S2 | Ripgrep `InquiryAdminService`, `listForLegacyToken`, `upsertSandboxGrowMonthly`, `/api/inquiries`, `sandbox-catalog/grow-monthly` |
| S3 | Enumerate `app/Console/Commands/`, `app/Jobs/`, `app/Listeners/`, `app/Events/` |
| S4 | Read `routes/console.php`, `bootstrap/app.php`, `routes/api.php`, `routes/platform-<vm100-deploy-ssh-user>.php` |
| S5 | Spot-check `app/Services/**` HTTP clients (`Http::`) for self-calls to L1/L2 |
| S6 | Grep repo `deploy/`, `docs/infrastructure/scripts/` for Artisan/cron touching inquiries/catalog |

**Not run:** PHPUnit, migrations, Artisan except via SSH read-only `schedule:list` / `list` on vm100.

### 2.2 SSH (read-only)

| Host | Method | Commands class |
|------|--------|----------------|
| Preview `51.79.159.241` | `.github/scripts/ssh-preview-vps.sh` | `crontab -l`, grep `/etc/cron.d`, grep `/data/coolify/applications` for `schedule:run`, `queue:work`, `artisan`, L1/L2 paths |
| vm100 | `CURSOR_VM100_SSH_*` + `write-ssh-key.sh` | Deploy-user crontab; grep `~/bin/*.sh`; `docker ps`; `docker exec vividworks-laravel-production php artisan schedule:list`; `artisan list` filter |

**Not run:** `tinker` with writes, queue workers, legacy HTTP curls, env/cat `.env`.

---

## 3. Repository findings (summary)

### 3.1 Legacy HTTP handlers (not classified as internal callers)

These are **public HTTP boundaries** — documented for completeness; E8 **internal** focus finds **no callers behind them**.

| Component | File:lines | Legacy use |
|-----------|------------|------------|
| L1 route | `laravel/routes/api.php` ~129 | `GET /inquiries` → `InquiryController` |
| L2 route | `laravel/routes/api.php` ~126–127 | `PUT /billing/sandbox-catalog/grow-monthly` + `throttle:12,1` |
| L1 controller | `InquiryController.php` ~14–37 | `config('services.[REDACTED].token')`; `listForLegacyToken()` |
| L2 controller | `BillingSandboxCatalogController.php` ~12–34 | Same token; `upsertSandboxGrowMonthly()` |

### 3.2 `services.<vm100-deploy-ssh-user>.token`

| Result | Evidence |
|--------|----------|
| **NO CONSUMER FOUND** | Zero matches in workspace; canonical config is `services.[REDACTED].token` in `laravel/config/services.php` line 38–39 |

### 3.3 Scheduled tasks / queue (repository)

| Location | Result |
|----------|--------|
| `routes/console.php` | Only `inspire` demo command |
| `Schedule::` in `laravel/` | **NO CONSUMER FOUND** |
| `app/Jobs/` | Directory **missing** |
| `app/Listeners/`, `app/Events/` | **None** |

---

## 4. Internal consumer register

| ID | Classification | File / reference | Caller type | Legacy surface | Auth / token | Trigger | Side effects | Active? | Evidence |
|----|----------------|------------------|-------------|----------------|--------------|---------|--------------|---------|----------|
| **E8-I01** | **DUPLICATE BUSINESS LOGIC** | `PlatformAdminInquiriesController.php` | HTTP (platform) | `InquiryAdminService::paginateForPlatform`, `toPlatformPayload`, export | Sanctum + `inquiries.view` / `inquiries.export` | Platform HTTP | Read `inquiries`; audit on show/export | **ACTIVE** when `platform.[REDACTED].enabled` and staff call API | `[repo]`; not legacy L1 |
| **E8-I02** | **DUPLICATE BUSINESS LOGIC** | `PlatformAdminBillingController.php` ~130–161 | HTTP (platform) | `BillingCatalogService::upsertSandboxGrowMonthly` | Sanctum + `billing.catalog.sandbox.write` | Platform HTTP PUT | DB upsert + `platform_audit_events` | **ACTIVE** (tests + SPA path) | `[repo]` `PlatformAdminBillingTest` |
| **E8-I03** | **DUPLICATE BUSINESS LOGIC** | `BillingSandboxCatalogController.php` | HTTP (legacy L2) | Same `upsertSandboxGrowMonthly` | `ADMIN_TOKEN` bearer | External HTTP PUT | DB upsert only | **ACTIVE** when route deployed + token set | `[repo]`; maps **R-06** external |
| **E8-I04** | **DUPLICATE BUSINESS LOGIC** | `InquiryController.php` | HTTP (legacy L1) | `listForLegacyToken()` | `ADMIN_TOKEN` bearer | External HTTP GET | Read `inquiries` | **ACTIVE** when token set | `[repo]`; **R-07** prod token empty (E3) |
| **E8-I05** | **INDIRECT INTERNAL CALLER** | `ContactController.php` ~30–33 | HTTP (public) | Creates `Inquiry` model rows | None (public contact) | `POST /api/contact` | **Write** inquiries consumed later by L1/platform | **ACTIVE** (production contact flow) | `[repo]`; not L1 consumer |
| **E8-I06** | **INDIRECT INTERNAL CALLER** | `BillingCheckoutService.php` ~51–53 | HTTP (tenant) | `BillingCatalogService::sandboxGrowMonthlyPrice()` **read** | Sanctum tenant user | Checkout flow | Reads catalog row L2 may upsert | **ACTIVE** | `[repo]`; depends on catalog DB not L2 HTTP |
| **E8-I07** | **INDIRECT INTERNAL CALLER** | `BillingGrowMonthlyConsentController.php` ~13 | HTTP (tenant) | `sandboxGrowMonthlyPrice()` read | Sanctum | `GET .../billing/grow-monthly/consent` | Read-only price display | **ACTIVE** | `[repo]` |
| **E8-I08** | **DOCUMENTATION ONLY** | `laravel/.env.example` ~37–38 | Config template | Comments L1 404 when empty; `ADMIN_TOKEN=` | N/A | Deploy setup | N/A | **UNKNOWN** live value | `[repo]`; **R-10**, **R-11** |
| **E8-I09** | **DOCUMENTATION ONLY** | `laravel/phpunit.xml` `ADMIN_TOKEN` test value | Test env | Feeds `services.[REDACTED].token` in tests | Test bearer | `php artisan test` / CI | None prod | **ACTIVE** in CI | `[repo]` → **R-02** |
| **E8-I10** | **DIRECT INTERNAL CALLER** (test HTTP) | `InquiryApiTest.php`, `BillingSandboxCatalogTokenTest.php`, `PlatformAdminInquiriesTest.php` (legacy paths) | PHPUnit `getJson`/`putJson` | L1/L2 routes in-process | Test token via config | CI / local test | DB fixtures only | **ACTIVE** in CI | `[repo]` → **R-02**, **R-03** |
| **E8-I11** | **NOT APPLICABLE** | `PlatformBootstrapSuperAdmin.php` | Artisan `gosme:platform-bootstrap-super-[REDACTED]` | Platform staff bootstrap | N/A | Manual ops gate | `platform_staff` + audit | **UNKNOWN** prod runs | `[repo]`; no L1/L2 |
| **E8-I12** | **NOT APPLICABLE** | `SiteSpecRenderCommand.php` | Artisan | Site render | N/A | CLI | Unrelated | **UNKNOWN** | `[repo]` |
| **E8-I13** | **NO CONSUMER FOUND** | `laravel/app` (Jobs/Listeners/Schedule) | — | L1/L2 internal | — | — | — | — | S3–S5 negative |
| **E8-I14** | **NO CONSUMER FOUND** | Internal `Http::` clients | PayPal, Cloudflare, design agent only | No self-URL to `/api/inquiries` or L2 | — | — | — | — | `[repo]` grep |
| **E8-I15** | **DOCUMENTATION ONLY** | `docs/infrastructure/scripts/vm100-monitor-centralpg-production.sh` ~12 | Host shell + `php artisan tinker` | **Counts** `inquiries` table | DB credentials on host | Manual/cron if installed | Read-only count | **UNKNOWN** on vm100 schedule | `[repo]` script; not L1/L2 API |
| **E8-I16** | **NOT APPLICABLE** (live cron) | `docs/infrastructure/scripts/prod-gosme-publish-smoke-vm100.sh` | vm100 cron via wrapper (E5) | `docker exec … artisan tinker` publish smoke | N/A | Daily 03:00 cron | Publish/unpublish site | **ACTIVE** cron; **INACTIVE** L1/L2 | `[repo]` + vm100 SSH grep `artisan` in bin scripts |

**No new external inventory IDs** required: internal findings attach to existing **R-02** (tests), **R-06/R-07** (HTTP legacy on Laravel hosts), and E7 migration matrix. **R-01–R-15 classifications unchanged.**

---

## 5. SSH verification findings

### 5.1 Preview VPS (`51.79.159.241`)

| Check | Result |
|-------|--------|
| Deploy SSH `crontab -l` | **Empty** |
| `/etc/cron.d` grep L1/L2 / `schedule:run` | **No matches** (this pass) |
| Coolify app tree grep `artisan` / `schedule:run` / `queue:work` | **No matches** in truncated grep |

**Limitation:** Staging Laravel **container interior** (scheduler worker, supervisor) **NOT VERIFIED** this pass; E1/E2 covered host routing only.

### 5.2 vm100 production

| Check | Result |
|-------|--------|
| Deploy user crontab | Health `*/5`; B3 publish wrapper `0 3` (E5) — **no** L1/L2 strings |
| `~/bin/*.sh` grep | `prod-gosme-publish-smoke-vm100.sh` uses `artisan tinker` for **site publish** only (E8-I16) |
| `docker ps` | `vividworks-laravel-production` |
| `docker exec … php artisan schedule:list` | **“No scheduled tasks have been defined.”** |
| `artisan list` filter inquir/catalog/gosme | **no_matching_commands** in grep output (container command list may differ from git HEAD; bootstrap command not confirmed live) |

**Limitation:** Host path `/var/www/vividworks-api` (php-fpm legacy) vs Docker API — monitor script **E8-I15** targets host app; **NOT VERIFIED** whether host cron still runs monitor separately from Docker production API.

---

## 6. Cron, scheduler, and queue

| System | Laravel scheduler | Queue workers | Legacy L1/L2 |
|--------|-------------------|---------------|--------------|
| **Repository** | Undefined (`Schedule::` absent) | No `app/Jobs` | **INACTIVE** |
| **vm100 Docker API** | Empty `schedule:list` | Not observed in `docker ps` | **INACTIVE** |
| **Preview VPS** | No cron driving `schedule:run` found | Not inspected in container | **INACTIVE** / **UNKNOWN** in Coolify UI |
| **PHPUnit** | N/A | N/A | **ACTIVE** test-only (**R-02**) |

---

## 7. Cross-reference to R-01–R-15 and E1–E7

| Inventory | E8 relevance |
|-----------|--------------|
| **R-02** PHPUnit | **E8-I09**, **E8-I10** — only **confirmed in-repo ACTIVE** internal exercisers of L1/L2 |
| **R-03** Platform tests + legacy path | **E8-I10** `PlatformAdminInquiriesTest` legacy HTTP |
| **R-06**, **R-13** Staging Laravel | Legacy = **HTTP only** (E8-I03/I04); no internal Artisan |
| **R-07** Production | E3 empty token → L1 **404**; no internal supplement |
| **R-08** M3 runbook | External HTTP operator — outside E8 |
| **R-11** Deploy script | Passes `ADMIN_TOKEN` key — enables **E8-I04** if set; not a caller |
| **R-14**, **R-15** | Remain **UNKNOWN** external — E8 does not disprove |
| **E7** | Internal duplicate services (**E8-I01/I02**) align with **DUAL-PATH COEXISTENCE** until K-Gate 3 |

Gate-prep **E8** checkbox: **repository pass complete**; **server pass partial** (vm100 Docker scheduler confirmed empty; staging container interior outstanding).

---

## 8. Migration recommendations (internal findings only)

| ID | Recommendation | Notes |
|----|----------------|-------|
| **E8-I01**, **E8-I02** | **NOT APPLICABLE** (already platform target) | Retire legacy HTTP when K-Gate 3 |
| **E8-I03**, **E8-I04** | **DUAL-PATH COEXISTENCE** | Keep until external consumers migrated (E7) |
| **E8-I05** | **NOT APPLICABLE** | Continues feeding inquiry store |
| **E8-I06**, **E8-I07** | **NOT APPLICABLE** | Read catalog via service — unaffected by retiring `ADMIN_TOKEN` HTTP if DB row remains |
| **E8-I10** | **DUAL-PATH COEXISTENCE** → retire legacy tests at K-Gate 3 | Align **R-02** |
| **E8-I11** | **NOT APPLICABLE** | Platform bootstrap separate gate |
| **E8-I13**, **E8-I14** | **NOT APPLICABLE** | No migration target |
| **E8-I15** | **NOT APPLICABLE** | Monitoring; optional switch to platform metrics later |
| **E8-I16** | **NOT APPLICABLE** | Unrelated smoke |

No migration executed.

---

## 9. Outstanding evidence

| # | Gap | Owner / next action |
|---|-----|---------------------|
| O1 | Coolify staging container: `schedule:run`, `queue:work`, supervisor | E9 deploy/CI or manual read-only `docker exec` |
| O2 | vm100 host `/var/www/vividworks-api` crontab vs Docker-only API | Confirm whether **E8-I15** monitor runs on host |
| O3 | Custom Artisan commands in **deployed** image vs git (gosme bootstrap) | `artisan list` full output in controlled read-only session |
| O4 | External **UNKNOWN** consumers (**R-14**, **R-15**) | E6 acknowledgement + E5 n8n export |

---

## 10. E9 recommendation

Proceed with **E9 — CI/CD** per gate-prep §2.2:

1. Re-verify `.github/workflows/*.yml` for `ADMIN_TOKEN`, `curl` to L1/L2, and secret **names** (GitHub MCP cannot list secrets — owner UI).
2. Record workflow run history for marketing-verify vs deploy workflows.
3. Deliverable: `GOSME-PHASE-K-CICD-LEGACY-SECRET-VERIFICATION-v1.0.md`.
4. Link **R-02** CI activation to any workflow that runs `php artisan test` including **E8-I10**.

---

## 11. Verification limitations

- Source presence ≠ production execution (except **ACTIVE** CI tests when workflows run).
- No `.env` or secret values read on servers.
- No business Artisan (`migrate`, bootstrap, tinker writes, queue dispatch).
- No HTTP probes to L1/L2.
- Express **Node** internal consumers — **out of scope** (E7 / **R-01**, **R-04**, **R-05**); not Laravel.
- MDR v1.2 and Phase J owner review **unchanged**.
- No commit, push, deploy, or application edits.

---

## 12. Operational integrity confirmation

- Read-only repository and SSH documentation pass.
- Uncommitted and untracked work preserved.