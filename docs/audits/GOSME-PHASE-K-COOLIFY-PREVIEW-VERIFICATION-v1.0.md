# GOSME ACC — Phase K Coolify & Preview VPS Verification (E1 / E2)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 16 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — External consumer owner verification **E1** (Coolify applications) & **E2** (Preview VPS `51.79.159.241`) |
| **Method** | Read-only repository cross-check + **live** SSH/docker/HTTP inspection (no secret values captured) |
| **Baseline references** | `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.2 E1/E2, `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` |
| **Phase K / K-Gate 1 overall** | **Unchanged** — this report advances E1/E2 evidence only; gate closure still requires owner sign-off, remaining consumers (E3–E10), and acceptance criteria in gate-prep §2.4 |

### Evidence legend (this document)

| Label | Use |
|-------|-----|
| **VERIFIED** | Strong evidence for the stated claim (repo **or** live ops, as noted) |
| **PARTIALLY VERIFIED** | Some evidence; material gaps remain |
| **NOT VERIFIED** | No acceptable evidence; live config inaccessible or caller identity unknown |

**Source tags:** `[repo]` = git/docs only · `[live]` = read-only inspection on `51.79.159.241` at timestamps below.

### Verification timestamps (UTC)

| Activity | Timestamp |
|----------|-----------|
| SSH session / `docker ps` / env **key** scan | **2026-12-16T14:53:05Z** |
| Traefik label dump + unauthenticated HTTP probes | **2026-12-16T14:53–14:54Z** (same session) |
| Supplemental L2 PUT + stack fingerprint + prod marketing probes | **2026-12-16T14:55Z** (same session) |

**No** Coolify UI API/login was used. Coolify app metadata beyond running containers: **NOT VERIFIED**.

---

## 1. Applications inspected

### 1.1 Preview VPS host

| Item | Finding | Classification |
|------|---------|----------------|
| Host | `vps-eaf0f2c8.vps.ovh.ca` (SSH target `51.79.159.241`) | **VERIFIED** `[live]` |
| Orchestration | Docker + Traefik `coolify-proxy` on network `coolify` `[repo]` + running containers `[live]` | **VERIFIED** |

### 1.2 Marketing preview (non-Coolify-managed container)

| Field | Value | Classification |
|-------|--------|----------------|
| Deploy path | `deploy/preview/vividpreview-deploy.sh` → container `vividpreview-site` | **VERIFIED** `[repo]` |
| Image (live) | `vividpreview:20261215T131503Z` | **VERIFIED** `[live]` |
| Coolify flag | Label `coolify.managed=false` on deploy script | **VERIFIED** `[repo]` |
| Stack | Node **v22.24.0** inside container | **VERIFIED** `[live]` |
| Hostname | `preview.vividworks.my` → port **8080** (Express marketing + embedded API) | **VERIFIED** `[live]` |

### 1.3 Coolify-managed applications (Laravel / Node), live containers

| Coolify UUID (prefix) | Container name (live) | Public hostname(s) (Traefik) | Stack | Classification |
|------------------------|-------------------------|------------------------------|-------|----------------|
| `cuasxybecmgbxocno5unto0x` | `cuasxybecmgbxocno5unto0x-20261211T163716` | `api-staging.vividworks.my` (+ sslip.io default host) | PHP **8.4** + Node in image | **VERIFIED** `[live]`; UUID **PARTIALLY VERIFIED** `[repo]` (I3 doc) |
| *(manual / script)* | `vividworks-platform-staging-api` | `api-platform-staging.vividworks.my` | PHP **8.4** | **VERIFIED** `[live]` |
| `6rsop9mwkmgnvccmmzd06z3r` | `6rsop9mwkmgnvccmmzd06z3r-20261211T155408` | `app-staging.vividworks.my` | Node **v22** (8080) | **VERIFIED** `[live]` |
| `gupd5txktpzj8am0ok2zjhj3` | `gupd5txktpzj8am0ok2zjhj3-20261105T050447` | sslip.io host only (no branded vividworks host on labels) | Node (3000) | **VERIFIED** `[live]` |
| `5aqgnhiz4qxpvs56kyik36el` | `5aqgnhiz4qxpvs56kyik36el-20261104T151200` | sslip.io host only | Node (3000) | **VERIFIED** `[live]` |

### 1.4 Production-related applications visible on same VPS (not vm100 API)

| Container | Hostname(s) | Stack | Role vs L1/L2 | Classification |
|-----------|-------------|-------|---------------|----------------|
| `vividworks-prod-site` | `vividworks.my`, marketing sslip.io alias | Node **v22** | Marketing + Express `/api/*` on **8080** | **VERIFIED** `[live]` |
| `gosme-saas-prod-site` | `gosme.my` | Node **v22** | SaaS marketing; not Laravel API | **VERIFIED** `[live]` |

**vm100 / GOSME production Laravel API** (`/api/*` on production API host per `AGENTS.md`): **NOT VERIFIED** on this VPS — no container observed for production Laravel API on `51.79.159.241`.

### 1.5 Platform infrastructure (context only)

| Container | Relevance to L1/L2 | Classification |
|-----------|-------------------|----------------|
| `coolify`, `coolify-db`, `coolify-redis`, `coolify-sentinel`, `coolify-proxy` | No application legacy routes | **VERIFIED** `[live]` — no `ADMIN_TOKEN` / `PLATFORM_ADMIN_ENABLED` keys |

---

## 2. Environment key presence (values never inspected or recorded)

Scan method: `docker inspect` → env var **names** only for `ADMIN_TOKEN` and `PLATFORM_ADMIN_ENABLED`.

| Container / app | `ADMIN_TOKEN` | `PLATFORM_ADMIN_ENABLED` | Classification |
|-----------------|---------------|---------------------------|----------------|
| `vividpreview-site` (preview marketing) | **Absent** | **Absent** | **VERIFIED** `[live]` |
| `cuasxybecmgbxocno5unto0x-…` (staging Laravel API) | **Present** | **Absent** | **VERIFIED** `[live]` |
| `vividworks-platform-staging-api` | **Present** | **Absent** | **VERIFIED** `[live]` |
| `vividworks-prod-site` | **Absent** | **Absent** | **VERIFIED** `[live]` |
| `gosme-saas-prod-site` | **Absent** | **Absent** | **VERIFIED** `[live]` |
| `6rsop9mwkmgnvccmmzd06z3r-…` (app staging) | **Absent** | **Absent** | **VERIFIED** `[live]` |
| All other running app containers on host | **Absent** | **Absent** | **VERIFIED** `[live]` |

Host build file (key names only):

| File | Keys matching audit scope | Classification |
|------|---------------------------|----------------|
| `/home/<user>/vividpreview/preview-build.env` | `VITE_LARAVEL_API_URL` only (no `ADMIN_TOKEN`, no `PLATFORM_ADMIN_ENABLED`) | **VERIFIED** `[live]` |

**Interpretation:** Preview marketing container is started by `vividpreview-deploy.sh` with `NODE_ENV` + `PORT` only `[repo]` — consistent with **absent** `ADMIN_TOKEN` on live preview.

---

## 3. Routing map (hostname → service → backend)

Traefik terminates TLS on `coolify-proxy` (`80`/`443`). Summary of **GOSME-relevant** routes:

| Hostname | Docker service / container | Backend port | Serves `/api/*` | Handler for `/api/inquiries` | Classification |
|----------|---------------------------|--------------|-----------------|-------------------------------|----------------|
| `preview.vividworks.my` | `vividpreview-site` | 8080 | **Yes** (Express in same container) | **Express** (`server/index.js`) | **VERIFIED** `[repo]`+`[live]` |
| `api-staging.vividworks.my` | `cuasxybecmgbxocno5unto0x-…` | 80 → Laravel/nginx | **Yes** | **Laravel** (`InquiryController`) | **VERIFIED** `[repo]`+`[live]` |
| `api-platform-staging.vividworks.my` | `vividworks-platform-staging-api` | 80 → Laravel | **Yes** | **Laravel** (same route table; separate deploy) | **VERIFIED** `[live]`; code parity **PARTIALLY VERIFIED** `[repo]` |
| `vividworks.my` | `vividworks-prod-site` | 8080 | **Yes** (Express) | **Express** | **VERIFIED** `[live]` |
| `app-staging.vividworks.my` | `6rsop9mwkmgnvccmmzd06z3r-…` | 8080 | Unprobed path set | Not primary API host for L1/L2 | **PARTIALLY VERIFIED** |
| `gosme.my` | `gosme-saas-prod-site` | 8080 | Marketing stack | Not Laravel L1/L2 | **VERIFIED** `[live]` |

Marketing preview **browser** API base: `VITE_LARAVEL_API_URL` in `preview-build.env` points at Laravel staging API host, not Express `[live]` key name + `[repo]` example `deploy/preview/preview-build.env.example`.

---

## 4. L1 / L2 endpoint exposure findings

Legacy definitions: **L1** `GET /api/inquiries` · **L2** `PUT /api/billing/sandbox-catalog/grow-monthly`  
Probes below used **no** `Authorization` header (no `ADMIN_TOKEN` on the wire).

### 4.1 L1 — `GET /api/inquiries`

| Host | HTTP (no bearer) | Inferred handler | Legacy L1 “active” on host? | Classification |
|------|------------------|------------------|----------------------------|----------------|
| `https://preview.vividworks.my/api/inquiries` | **404** | Express — matches “no `ADMIN_TOKEN` env → 404” `[repo]` | **No** (route effectively disabled) | **VERIFIED** `[repo]`+`[live]` |
| `https://vividworks.my/api/inquiries` | **404** | Express; container has no `ADMIN_TOKEN` key | **No** | **VERIFIED** `[live]` |
| `https://api-staging.vividworks.my/api/inquiries` | **401** | Laravel — route exists, bearer required | **Yes** (auth gate) | **VERIFIED** `[live]` |
| `https://api-platform-staging.vividworks.my/api/inquiries` | **401** | Laravel | **Yes** (auth gate) | **VERIFIED** `[live]` |

### 4.2 L2 — `PUT /api/billing/sandbox-catalog/grow-monthly`

Express has **no** L2 route `[repo]` **VERIFIED**.

| Host | HTTP (no bearer, PUT + JSON body) | Classification |
|------|-----------------------------------|----------------|
| `https://api-staging.vividworks.my/.../grow-monthly` | **401** | **VERIFIED** `[live]` — L2 exposed on staging Laravel API |
| `https://api-platform-staging.vividworks.my/.../grow-monthly` | **404** | **VERIFIED** `[live]` — path not exposed on this vhost (or not deployed on that image) |
| Marketing hosts (`preview`, `vividworks.my`) | Not applicable (no L2 in Express) | **VERIFIED** `[repo]` |

### 4.3 Platform <vm100-deploy-ssh-user> flag

| Finding | Classification |
|---------|----------------|
| `PLATFORM_ADMIN_ENABLED` **absent** on all inspected app containers on VPS | **VERIFIED** `[live]` |
| Platform Sanctum routes expected **503** when flag false/off `[repo]` | **PARTIALLY VERIFIED** — not probed with staff token in this task |

### 4.4 Health sanity

| URL | HTTP | Note | Classification |
|-----|------|------|----------------|
| `preview.vividworks.my/api/health` | **200** | Express | **VERIFIED** `[live]` |
| `api-staging.vividworks.my/api/health` | **200** | Laravel | **VERIFIED** `[live]` |
| `api-platform-staging.vividworks.my/api/health` | **503** | Degraded / maintenance / config | **VERIFIED** `[live]` — <pve-ssh-user> cause **NOT VERIFIED** |

---

## 5. Possible external consumers (inference only)

| Caller class | Likely target | Evidence | Classification |
|--------------|---------------|----------|----------------|
| **Marketing frontend (preview)** | `api-staging.vividworks.my` for SaaS/auth flows via `VITE_LARAVEL_API_URL` | `[live]` env key + `[repo]` build example | **PARTIALLY VERIFIED** |
| **Marketing frontend (preview)** | Express `POST /api/contact` on `preview.vividworks.my` | `[repo]` `server/index.js` | **PARTIALLY VERIFIED** (not L1) |
| **Express server** | Internal file/pg store for inquiries on hosts **with** `ADMIN_TOKEN` | `[repo]` | **NOT VERIFIED** on preview/prod marketing VPS (token absent) |
| **Laravel application** | Serves L1/L2 when `ADMIN_TOKEN` set | `[live]` on staging API containers | **VERIFIED** capability; **NOT VERIFIED** inbound caller identity |
| **Human operators / README curls** | May target preview or `api-staging` | `[repo]` README | **NOT VERIFIED** (no access logs reviewed) |
| **M3 runbook operators** | L2 on staging API | `[repo]` runbook | **NOT VERIFIED** live usage |
| **Scheduled jobs** | Legacy HTTP | SSH user `crontab` — no matching lines | **NOT VERIFIED** (other users/system cron not scanned) |
| **Admin SPA** | Platform Sanctum only | `[repo]` inventory | **VERIFIED** — not an `ADMIN_TOKEN` consumer |
| **CI/CD** | — | No `ADMIN_TOKEN` in workflow YAML `[repo]` | **VERIFIED** `[repo]`; GitHub secret usage **NOT VERIFIED** |

---

## 6. Repository vs live operational evidence (summary)

| Topic | Repository | Live (this task) |
|-------|------------|------------------|
| Two stacks for L1 (Express vs Laravel) | **VERIFIED** | **VERIFIED** routing split by hostname |
| Preview deploy = Node container | **VERIFIED** | **VERIFIED** |
| Staging API = Coolify Laravel app UUID | **PARTIALLY VERIFIED** | **VERIFIED** container + hostname |
| `ADMIN_TOKEN` on preview marketing | Unknown | **Absent** — L1 returns **404** |
| `ADMIN_TOKEN` on `api-staging` | Unknown | **Present** (key only) — L1/L2 return **401** without bearer |
| `PLATFORM_ADMIN_ENABLED` anywhere on VPS | Unknown | **Absent** on all scanned app containers |
| External consumer call graph | Inventory placeholders | Caller IDs still **NOT VERIFIED** |

---

## 7. Unresolved items and owner actions

| # | Item | Classification | Recommended owner action |
|---|------|----------------|--------------------------|
| U1 | Coolify UI export / screenshot per E1 checklist (inventory §4 C1–C2) | **NOT VERIFIED** | Attach Coolify app list + env **key** screenshot (no values) |
| U2 | Confirm **ACTIVE** vs **INACTIVE** for R-04, R-06, R-08, R-09 (inventory) | **NOT VERIFIED** | Sign gate-prep §2.3 rows C-07, C-08 after log review |
| U3 | Who holds staging `ADMIN_TOKEN` and last use (L1/L2) | **NOT VERIFIED** | Access log / operator interview |
| U4 | `api-platform-staging` health **503** | **NOT VERIFIED** cause | Ops triage (out of scope for this read-only pass) |
| U5 | L2 on `api-platform-staging` **404** vs present on `api-staging` | **PARTIALLY VERIFIED** | Confirm whether platform-staging image should expose L2 or is intentionally divergent |
| U6 | vm100 production Laravel API env keys & routing (E3) | **NOT VERIFIED** | Separate E3 verification |
| U7 | System-wide cron / Coolify scheduled tasks hitting legacy URLs | **NOT VERIFIED** | Read-only audit of <pve-ssh-user>/coolify schedules |
| U8 | E1/E2 owner sign-off checkbox in gate-prep §2.2 | Pending | Khairul ☐ after reviewing this document |

---

## 8. Updated E1 / E2 status (workstream only)

| Checklist | Before (gate-prep / inventory) | After this verification | Notes |
|-----------|-------------------------------|-------------------------|--------|
| **E1 — Coolify applications** | ☐ not executed; env/routing **NOT VERIFIED** | ☐ formal sign-off still required | **Live container + Traefik + env key scan: PARTIALLY VERIFIED.** Coolify UI parity **NOT VERIFIED**. |
| **E2 — Preview VPS** | ☐ not executed | ☐ formal sign-off still required | **SSH read-only + HTTP probes: PARTIALLY VERIFIED.** Consumer activity **NOT VERIFIED**. |

**K-Gate 1 overall:** remains **incomplete** (unchanged). This document satisfies **repository-agent** execution of read-only E1/E2 inspection; it does **not** close G1-1 or replace owner acceptance in `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §2.4.

---

## 9. Operational integrity statement

This task performed **read-only** operations only:

- No `.env`, Coolify variables, containers, or VPS configuration were modified.
- No services were restarted or redeployed.
- No HTTP request included a legacy `ADMIN_TOKEN` or bearer secret.
- No migrations, database writes, or application code changes.
- No git commit or push.

---

## 10. Commands and artifacts (method audit)

| Step | Method |
|------|--------|
| SSH | `.github/scripts/ssh-preview-vps.sh` (dashboard secrets; key material not logged) |
| Container inventory | `docker ps`, `docker inspect` (labels + env **names**) |
| HTTP | `curl` status codes only from VPS egress to public hostnames |
| Repository cross-check | Paths cited in `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` §6 |

**Related inventory row updates (for owner merge into R-04 / R-06):**

| ID | Suggested operational status | Last verified (live) | Notes |
|----|-----------------------------|----------------------|-------|
| **R-04** | L1 **INACTIVE** on preview (no token; 404) | 2026-12-16 | Express still serves route logic if token added |
| **R-06** | L1/L2 **reachable** on `api-staging` (401 without bearer) | 2026-12-16 | `ADMIN_TOKEN` key present |
| **R-05** | L1 **INACTIVE** on `vividworks.my` marketing container (404) | 2026-12-16 | Same Express semantics |

Owner must still confirm migration classification and sign consumer register rows.