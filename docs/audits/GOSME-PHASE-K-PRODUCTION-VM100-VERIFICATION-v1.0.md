# GOSME ACC — Phase K Production vm100 Laravel API Verification (E3)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E3** production Laravel API (`api.vividworks.my` / vm100) |
| **Method** | Read-only SSH, Docker, nginx config review, unauthenticated HTTP probes, nginx access-log aggregates (no bearer tokens, no secret values) |
| **References** | `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` (R-07), `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.2 E3 |
| **K-Gate / Phase K** | **Not updated** — this report adds E3 evidence only; it does not authorize migration or close any gate |

### Classification (this document)

| Label | Meaning |
|-------|---------|
| **VERIFIED** | Claim supported by repo and/or live inspection as cited |
| **PARTIALLY VERIFIED** | Material evidence with gaps (e.g. key present but runtime empty; logs incomplete window) |
| **NOT VERIFIED** | No acceptable evidence |

**Sources:** `[repo]` git/docs · `[live]` read-only on vm100 via `CURSOR_VM100_SSH_*`

### Verification timestamps (UTC)

| Activity | Timestamp |
|----------|-----------|
| SSH: host, Docker, env **key** scan, listeners | **2026-12-16T14:58:48Z** |
| nginx routing, localhost HTTP probes, `schedule:list`, cron | **2026-12-16T14:59Z** (same session) |
| Runtime config presence checks (non-empty token / platform flag), nginx log aggregates + gzip scan | **2026-12-16T15:00Z** (same session) |
| Public HTTPS probes (agent egress → `api.vividworks.my`) | **2026-12-16T15:00Z** |

---

## 1. Production API host, containers, and routing

### 1.1 Host

| Item | Value | Classification |
|------|--------|----------------|
| SSH hostname | `vividworks-vm100` | **VERIFIED** `[live]` |
| Public API URL (canonical) | `https://api.vividworks.my` | **VERIFIED** `[repo]` governance/ops docs |
| Edge | nginx on host `:80`/`:443`; Cloudflare in front (ops docs) | **PARTIALLY VERIFIED** `[repo]` — Cloudflare hop not probed |

### 1.2 Running application container

| Field | Live value | Classification |
|-------|------------|----------------|
| Container | `vividworks-laravel-production` | **VERIFIED** `[live]` |
| Image tag | `vividworks-laravel-production:b9d4761` | **VERIFIED** `[live]` |
| Created | 2026-12-14T15:31:00Z | **VERIFIED** `[live]` |
| Health | Up ~47h, healthy (Docker healthcheck) | **VERIFIED** `[live]` |
| Bind | `127.0.0.1:18080` → container port 80 | **VERIFIED** `[live]` + `[repo]` `deploy/prod-api-laravel-docker/docker-compose.production.yml` |
| Stack | PHP/Laravel in Docker (not Node Express) | **VERIFIED** `[live]` |

No other application Docker containers were running on vm100 at inspection time.

### 1.3 nginx routing (`api.vividworks.my`)

| Path pattern | Upstream | Classification |
|--------------|----------|----------------|
| `server_name api.vividworks.my` | HTTPS + HTTP vhost | **VERIFIED** `[live]` `/etc/nginx/sites-available/vividworks-api` |
| `location ^~ /api/` | `proxy_pass http://127.0.0.1:18080` | **VERIFIED** `[live]` |
| Legacy PHP-FPM fastcgi for `/api/` | Commented in `vividworks-api-docker-proxy.conf` snippet | **VERIFIED** `[live]` — production API path is **Docker proxy**, not host php-fpm |

**Enabled sites on vm100:** `vividworks-api` + default catch-all (`server_name _`) only — no Express marketing vhost for `vividworks.my` / `gosme.my` on this host.

| Classification | |
|----------------|--|
| **VERIFIED** `[live]` — vm100 serves **Laravel API** for `api.vividworks.my` only; Express is **not** the handler for this hostname on vm100. |

---

## 2. Environment keys (`ADMIN_TOKEN`, `PLATFORM_ADMIN_ENABLED`)

Values were **not** read, logged, or transmitted. Checks used env var **names** (Docker inspect), `grep '^KEY='` presence on env files, and Laravel bootstrap checks that report only **empty vs non-empty** / **boolean**.

| Location | `ADMIN_TOKEN` key | `PLATFORM_ADMIN_ENABLED` key | Classification |
|----------|-------------------|-------------------------------|----------------|
| Container `vividworks-laravel-production` (Docker env names) | **Present** | **Absent** | **VERIFIED** `[live]` |
| `$HOME/vividworks-api-docker/.env` | **Present** | **Absent** | **VERIFIED** `[live]` |
| `/var/www/vividworks-api/.env` | **Present** | **Absent** | **VERIFIED** `[live]` |

### Runtime Laravel config (non-revealing)

| Check | Result | Implication | Classification |
|-------|--------|-------------|----------------|
| `config('services.<vm100-deploy-ssh-user>.token')` length | **EMPTY_OR_UNSET** at runtime in container | L1 returns **404** “not found” per `InquiryController` when token string is empty `[repo]` | **VERIFIED** `[live]`+`[repo]` |
| `config('platform.<vm100-deploy-ssh-user>.enabled')` | **`false`** | Platform <vm100-deploy-ssh-user> routes not enabled | **VERIFIED** `[live]` |

**Summary:** Legacy shared-secret **key material exists in env files** but is **not effective** in the running app for L1 (empty resolved token). This is **PARTIALLY VERIFIED** operational posture — not the same as staging API where a non-empty token yields **401** without bearer.

---

## 3. L1 / L2 route availability (no bearer token)

Probes: **no** `Authorization` header. Legacy: **L1** `GET /api/inquiries` · **L2** `PUT /api/billing/sandbox-catalog/grow-monthly`.

### 3.1 Registered routes (deployed image `b9d4761`)

| Route | `php artisan route:list` | Classification |
|-------|--------------------------|----------------|
| `GET api/inquiries` | **Registered** (`Api\InquiryController`) | **VERIFIED** `[live]` |
| `PUT api/billing/sandbox-catalog/grow-monthly` | **Not registered** (no match) | **VERIFIED** `[live]` — L2 **not in current production image** |

`[repo]` `laravel/routes/api.php` on `main` defines both L1 and L2 — production image is **behind** that surface for L2.

### 3.2 HTTP status (unauthenticated)

| Target | L1 `GET /api/inquiries` | L2 `PUT .../grow-monthly` | Classification |
|--------|-------------------------|---------------------------|----------------|
| `http://127.0.0.1:18080` (on vm100) | **404** | **404** | **VERIFIED** `[live]` |
| `https://api.vividworks.my` (public) | **404** | **404** | **VERIFIED** `[live]` |
| `GET /api/health` (sanity) | **200** | — | **VERIFIED** `[live]` |

**Interpretation**

| Endpoint | Exposure on production today | Classification |
|----------|------------------------------|----------------|
| **L1** | Path exists; behaves as **disabled** (404) because runtime <vm100-deploy-ssh-user> token is empty | **VERIFIED** `[live]` |
| **L2** | **Not routed** in deployed build | **VERIFIED** `[live]` |

Authenticated legacy behavior (401/200 with valid bearer) was **not** tested (forbidden in this task).

---

## 4. Express vs Laravel by public hostname (vm100 scope)

| Hostname | Served from vm100? | Backend for `/api/*` | L1/L2 relevance | Classification |
|----------|-------------------|----------------------|-----------------|---------------|
| **`api.vividworks.my`** | **Yes** | **Laravel** (Docker `:18080`) | L1 route only; effective off; L2 absent | **VERIFIED** `[live]` |
| **`vividworks.my`** | **No** (not in vm100 nginx vhosts) | Marketing Express lives on preview VPS per `GOSME-PHASE-K-COOLIFY-PREVIEW-VERIFICATION-v1.0.md` | Out of E3 vm100 scope | **VERIFIED** `[live]` nginx + cross-ref |
| **`gosme.my`** | **No** on vm100 | SaaS static/Node elsewhere | N/A | **VERIFIED** `[live]` nginx + cross-ref |

---

## 5. Access logs and historical L1/L2 usage

Logs: `/var/log/nginx/access.log` (+ `access.log.1`, rotated `.gz` archives). Analysis: **counts and status codes only**; no `Authorization` fields printed.

| Log scope | `/api/inquiries` lines | `sandbox-catalog/grow-monthly` lines | Classification |
|-----------|------------------------|--------------------------------------|----------------|
| `access.log` + `access.log.1` | **0** | **0** | **VERIFIED** `[live]` |
| All `access.log.*.gz` (zgrep) | **0** matches reported | **0** matches reported | **VERIFIED** `[live]` |

| Topic | Finding | Classification |
|-------|---------|----------------|
| Caller IP / User-Agent for L1/L2 | No log lines to attribute | **NOT VERIFIED** |
| Log retention window | ~14 rotated daily files present | **PARTIALLY VERIFIED** `[live]` |
| Cloudflare / origin-only gaps | Upstream CDN logs not inspected | **NOT VERIFIED** |

**Conclusion:** No **observable** historical L1/L2 HTTP traffic on vm100 nginx in available logs. That does **not** prove zero lifetime use (other hosts, logs elsewhere, or authenticated calls outside retention).

---

## 6. Internal Laravel and scheduled consumers

| Mechanism | Finding | Legacy L1/L2? | Classification |
|-----------|---------|---------------|----------------|
| `php artisan schedule:list` (in container) | **No scheduled tasks defined** | No | **VERIFIED** `[live]` |
| Deploy-user crontab | One line: `prod-gosme-b3-publish-alert-wrapper.sh` (03:00 UTC daily) | **Not** L1/L2 per name; script uses publish smoke path `[repo]` | **PARTIALLY VERIFIED** |
| In-repo `laravel/routes/console.php` | Default inspire command only | No legacy HTTP | **VERIFIED** `[repo]` |
| In-app PHP callers of legacy routes | Not searched on server filesystem | — | **NOT VERIFIED** |

---

## 7. Possible external consumers (inference)

| Caller | Likely production target | Evidence | Classification |
|--------|-------------------------|----------|----------------|
| **Studio / SaaS frontends** | `https://api.vividworks.my` Sanctum customer APIs | `[repo]` `VITE_LARAVEL_API_URL=https://api.vividworks.my` patterns | **PARTIALLY VERIFIED** — not legacy token |
| **Human operators / M3 runbook** | May document L2 against **staging**; production L2 absent in image | `[repo]` runbooks | **NOT VERIFIED** production legacy use |
| **n8n / health monitors** | `GET /api/health` only in workflow snippet `[repo]` | **NOT VERIFIED** for L1/L2 |
| **Owner laptops with saved bearer** | Could call L1 if token were non-empty | No log evidence | **NOT VERIFIED** |
| **CI/CD** | No `ADMIN_TOKEN` in workflow YAML `[repo]` | GitHub secrets on prod deploy | **NOT VERIFIED** |

Inventory row **R-07** (production Laravel L1/L2): update for owner merge — **L1 disabled at runtime (404)**; **L2 not deployed** on `b9d4761`; **ADMIN_TOKEN** key present, runtime empty.

---

## 8. Repository vs live operational evidence

| Topic | Repository | vm100 live (this task) |
|-------|------------|------------------------|
| Canonical prod API host | `api.vividworks.my` | **VERIFIED** reachable, Laravel Docker |
| Docker compose localhost `18080` | Documented | **VERIFIED** |
| L1 + L2 in `api.php` | **VERIFIED** on `main` | L1 registered; **L2 missing** in image |
| `ADMIN_TOKEN` in `.env.example` | **VERIFIED** | Key present; runtime token **empty** |
| `PLATFORM_ADMIN_ENABLED` | Platform middleware `[repo]` | **false** at runtime |
| Express on prod API host | Not expected | **VERIFIED** absent for `api.vividworks.my` |
| R-07 operational consumers | **NOT VERIFIED** | Still **NOT VERIFIED** (no log callers) |

---

## 9. Unresolved items and owner actions

| # | Item | Classification | Recommended action |
|---|------|----------------|---------------------|
| U1 | Confirm whether **empty** `ADMIN_TOKEN` at runtime is **intentional** vs mis-synced `.env` into Docker | **PARTIALLY VERIFIED** | Ops compare `vividworks-api-docker/.env` with container effective env (values in secure channel only) |
| U2 | **Deploy L2** (and ACC platform routes) to production image when authorized | **NOT VERIFIED** future state | Track in Phase K implementation gate — not this read-only task |
| U3 | **Caller identification** for legacy endpoints | **NOT VERIFIED** | If token re-enabled, enable safe audit logging or review CDN logs |
| U4 | Sign **E3** checkbox in gate-prep §2.2 after reviewing this document | Pending | Khairul ☐ |
| U5 | Reconcile inventory **R-07** migration row with “L2 not on prod image” | **PARTIALLY VERIFIED** | Owner updates consumer register |
| U6 | Cloudflare/WAF logs for `/api/inquiries` | **NOT VERIFIED** | Optional read-only export |

---

## 10. E3 workstream status (only)

| Checklist | Before | After this verification |
|-----------|--------|-------------------------|
| **E3 — vm100 / production API** | ☐ not executed; **NOT VERIFIED** | Read-only live inspection **complete**; owner formal sign-off still **☐** |

**E3 evidence quality:** **PARTIALLY VERIFIED** overall — strong on routing, container, env keys, route registration, and unauthenticated HTTP; **NOT VERIFIED** on historical callers and authenticated legacy behavior.

**K-Gate 1 / Phase K:** unchanged (not marked complete; migration not authorized).

---

## 11. Operational integrity statement

- No bearer tokens or authenticated legacy endpoint calls.
- No secret values printed or stored in this document.
- No configuration, migrations, database writes, restarts, or deployments.
- No application code changes, commits, or pushes.
- Uncommitted workspace state preserved.

---

## 12. Methods (audit trail)

| Step | Command / access |
|------|-------------------|
| SSH | `CURSOR_VM100_SSH_USER` / `CURSOR_VM100_SSH_HOST` + `write-ssh-key.sh` (key not logged) |
| Docker | `docker ps`, `docker inspect` (env names), `docker exec … artisan route:list`, `schedule:list` |
| Laravel bootstrap | PHP one-liners reporting **empty/non-empty** and **platform.<vm100-deploy-ssh-user>.enabled** only |
| HTTP | `curl` status codes: localhost `:18080` and public `https://api.vividworks.my` |
| nginx | Read `sites-available/vividworks-api`, snippet; log `grep`/`zgrep` **counts** (sudo where permitted) |