# GOSME Publish — Production / staging domain separation (Phase 1)

**Document ID:** GOSME-PROD-STG-SEP-01  
**Date (UTC):** 2026-12-11 (audit run)  
**Project:** VividWorks GOSME Publish  
**Mode:** **READ-ONLY AUDIT + IMPLEMENTATION PLAN** — no infrastructure, deploy, DNS, DB, or commit changes performed in this task  
**Baseline audits:** `GOSME-PRODUCTION-READINESS-AUDIT-2026-12-12.md`, `AGENT-AUDIT-GOSME-PUBLISH-12H-2026-12-11.md`  
**Owner decision:** Authoritative architecture in §1 below (supersedes `sites.vividworks.my` as production customer domain)

---

## 1. Owner-approved target architecture

| Environment | Customer sites (parent host) | Laravel API | Central PG database |
|-------------|-------------------------------|-------------|---------------------|
| **Production** | `*.gosme.my` | `api.vividworks.my` | `vividworks_production_db` |
| **Staging** | `*.staging.gosme.my` | `api-staging.vividworks.my` | `vividworks_staging_db` |

### Mandatory rules (owner)

1. `gosme.my` = official **production** customer-facing domain.  
2. `staging.gosme.my` = **staging/testing only** (customer URLs under `*.staging.gosme.my`).  
3. Separate Cloudflare Worker deployments per environment.  
4. Separate R2 buckets.  
5. Separate KV namespaces.  
6. Production Laravel **never** uses staging R2/KV.  
7. Staging Laravel **never** uses production R2/KV.  
8. Central PostgreSQL remains canonical.  
9. Do not replace/delete/disrupt production customer data.  
10. Preserve existing staging until replacement is **verified**.

### Target resource map (not yet live)

| Resource | Production target | Staging target |
|----------|-------------------|----------------|
| Worker script | `gosme-site-delivery-production` | `gosme-site-delivery-staging` (existing name) |
| Worker route | `*.gosme.my/*` | `*.staging.gosme.my/*` |
| `PARENT_HOST` (Worker var) | `gosme.my` | `staging.gosme.my` |
| R2 bucket | `vividworks-site-releases-production` | `vividworks-site-releases-staging` |
| KV namespace | **new** production namespace (name TBD) | `vividworks-gosme-publish-staging` (`00c24917ab1b43f987238912683a16ab`) |

### Architecture diagrams (target end state)

```mermaid
flowchart TB
  subgraph prod [Production]
    PB[Browser slug.gosme.my]
    CFp[Cloudflare zone gosme.my]
    Wp[gosme-site-delivery-production]
    R2p[R2 vividworks-site-releases-production]
    KVp[KV production namespace]
    APIp[api.vividworks.my Laravel]
    DBp[(vividworks_production_db)]
    PB --> CFp --> Wp
    Wp --> KVp
    Wp --> R2p
    APIp --> DBp
    APIp -->|mirror PUT| R2p
    APIp -->|index PUT/DELETE| KVp
  end
```

```mermaid
flowchart TB
  subgraph stg [Staging]
    SB[Browser slug.staging.gosme.my]
    CFs[Cloudflare zone gosme.my]
    Ws[gosme-site-delivery-staging]
    R2s[R2 vividworks-site-releases-staging]
    KVs[KV vividworks-gosme-publish-staging]
    APIs[api-staging.vividworks.my Laravel]
    DBs[(vividworks_staging_db)]
    SB --> CFs --> Ws
    Ws --> KVs
    Ws --> R2s
    APIs --> DBs
    APIs -->|mirror PUT| R2s
    APIs -->|index PUT/DELETE| KVs
  end
```

**Critical sequencing constraint:** Today `*.gosme.my/*` is bound to the **staging** Worker. Production cannot own that route until staging moves to `*.staging.gosme.my/*` and is verified.

---

## 2. Current infrastructure audit (fresh, read-only)

**Audit timestamp:** 2026-12-11 UTC. **Cloudflare:** read-only API (agent account). **HTTP:** read-only `curl`. **No** SSH to vm100/Coolify env reads.

### 2.1 Staging (live today)

| Item | Value | Status | Evidence |
|------|--------|--------|----------|
| Worker | `gosme-site-delivery-staging` | **VERIFIED** | CF API `workers/scripts` |
| Route | `*.gosme.my/*` → staging script | **VERIFIED** | Route id `9ee40c7e008c47c89e7c478c1f69841e` |
| R2 | `vividworks-site-releases-staging` | **VERIFIED** | CF buckets list |
| KV | `vividworks-gosme-publish-staging` | **VERIFIED** | CF KV list |
| DNS | `*.gosme.my` → `192.0.2.1` proxied | **VERIFIED** | CF DNS; comment references staging Worker |
| DNS `*.staging.gosme.my` | — | **NOT CONFIGURED** | No record in zone `gosme.my` |
| Route `*.staging.gosme.my/*` | — | **NOT CONFIGURED** | CF routes list (only `*.gosme.my/*`) |
| API health | `api-staging.vividworks.my` | **VERIFIED** | curl **200** |
| Browse smoke | `https://spae2e-demo.gosme.my/` | **VERIFIED** | curl **200** + `X-Vividworks-Release-Id` |
| Browse `*.staging.gosme.my` | — | **NOT CONFIGURED** | curl `spae2e-demo.staging.gosme.my` → SSL handshake failure |

### 2.2 Production

| Item | Value | Status | Evidence |
|------|--------|--------|----------|
| API health | `api.vividworks.my` | **VERIFIED** | curl **200** `storage: postgres` |
| Worker production | — | **NOT CONFIGURED** | CF API: only staging script |
| R2 production bucket | — | **NOT CONFIGURED** | CF buckets: staging only |
| KV production | — | **NOT CONFIGURED** | CF KV: staging namespace only |
| Route `*.gosme.my/*` for production | — | **BLOCKED** | Route already attached to staging Worker |
| Publish DB tables | — | **NOT VERIFIED** | Ops doc: prod ~5 migrations vs staging publish tables on staging DB |
| Laravel prod `SITE_PUBLISH_*` env | — | **NOT VERIFIED** | No read-only host access in this audit |

### 2.3 Zone scope

| Item | Status | Evidence |
|------|--------|----------|
| Zone `gosme.my` active | **VERIFIED** | Prior audits + CF DNS API zone id `f9398de8615fb996429ce98c96a91e49` |
| Separate zone `staging.gosme.my` | **NOT CONFIGURED** | Staging hostnames are **labels under** `gosme.my`, not a separate CF zone (expected for owner model) |
| Additional CF zones purchased | — | **BLOCKED** without owner approval (task boundary) |

---

## 3. DNS and Cloudflare route analysis

### 3.1 Current DNS (zone `gosme.my`)

| Name | Type | Content | Proxied | Notes |
|------|------|---------|---------|--------|
| `*.gosme.my` | A | `192.0.2.1` | yes | Serves Phase B; Worker handles HTTP |

**NOT CONFIGURED:** `*.staging.gosme.my` (or equivalent wildcard for `slug.staging.gosme.my`).

### 3.2 Worker routes (zone `gosme.my`)

| Pattern | Script | Status |
|---------|--------|--------|
| `*.gosme.my/*` | `gosme-site-delivery-staging` | **VERIFIED** (misaligned with owner target) |
| `*.staging.gosme.my/*` | — | **NOT CONFIGURED** |

### 3.3 Feasibility of `*.staging.gosme.my` on the **current** zone

| Question | Assessment | Status |
|----------|------------|--------|
| Can Cloudflare host `foo.staging.gosme.my` in zone `gosme.my`? | Yes — multi-label names under one zone are standard | **VERIFIED** (platform capability; not deployed) |
| Can Worker route `*.staging.gosme.my/*` coexist with `*.gosme.my/*` on same zone? | Yes — patterns are distinct; different scripts | **VERIFIED** (CF route model; patterns not yet created) |
| SSL for `*.staging.gosme.my` | Universal SSL on `gosme.my` typically covers `*.gosme.my` and often `*.*.gosme.my` — confirm in dashboard before cutover | **NOT VERIFIED** (dashboard check required) |
| DNS wildcard for staging | Add proxied A/AAAA `*.staging.gosme.my` → `192.0.2.1` (Phase B pattern) analogous to production wildcard | **NOT CONFIGURED** — planned, not executed |
| Apex `staging.gosme.my` | Optional redirect/landing; not required for `slug.staging.gosme.my` if wildcard exists | **NOT CONFIGURED** |

**Conclusion:** `staging.gosme.my` customer URLs are **technically feasible** on the **existing** `gosme.my` zone **without** a new zone, subject to **NOT VERIFIED** SSL edge case check and **implementation** of DNS + route + Worker `PARENT_HOST=staging.gosme.my`.

### 3.4 Route ownership conflict (blocker)

| Finding | Status |
|---------|--------|
| Exactly one Worker can own `*.gosme.my/*` per zone | **VERIFIED** (current binding) |
| Production cutover requires **moving** staging off `*.gosme.my/*` first | **VERIFIED** (owner rule + live state) |

---

## 4. Worker configuration comparison

### 4.1 Repository (`workers/gosme-site-delivery/wrangler.jsonc`) — **VERIFIED** file read

| Env block | Service name (deploy) | `PARENT_HOST` | Routes | R2 bucket | KV id |
|-----------|----------------------|---------------|--------|-----------|-------|
| `staging` (live) | `gosme-site-delivery-staging` | `gosme.my` | `*.gosme.my/*` | staging | `00c24917…` |
| `production` (not deployed) | `gosme-site-delivery` → becomes `…-production` with `--env production` naming | `gosme.my` | none | production name | **missing** |

### 4.2 Runtime code (`src/index.ts`) — **VERIFIED**

- `PARENT_HOST` is an **environment variable**; no hard-coded host.  
- Supports **any** parent host string, including `staging.gosme.my` and `gosme.my`.  
- Slug parsing: `slugFromHost(host, parentHost)` — for `kedai.staging.gosme.my` + `PARENT_HOST=staging.gosme.my` → slug `kedai` (**VERIFIED** by code review; add unit test in implementation phase).

### 4.3 Gap vs owner target

| Requirement | Repo / live today | Status |
|---------------|-------------------|--------|
| Staging `PARENT_HOST=staging.gosme.my` | `gosme.my` | **NOT CONFIGURED** |
| Staging route `*.staging.gosme.my/*` | `*.gosme.my/*` | **NOT CONFIGURED** |
| Production Worker + KV + routes | partial wrangler only | **NOT CONFIGURED** |

---

## 5. R2 and KV separation matrix

| | Staging (target) | Staging (live) | Production (target) | Production (live) |
|---|------------------|----------------|---------------------|-------------------|
| Bucket | `vividworks-site-releases-staging` | **VERIFIED** exists | `vividworks-site-releases-production` | **NOT CONFIGURED** |
| KV | same staging NS | **VERIFIED** | dedicated prod NS | **NOT CONFIGURED** |
| Laravel bucket selection | `SITE_PUBLISH_R2_BUCKET` per host | staging bucket on Coolify (**NOT VERIFIED** values) | prod bucket on vm100 | **NOT VERIFIED** |
| Laravel KV selection | `SITE_PUBLISH_KV_NAMESPACE_ID` per host | staging id on Coolify | prod id on vm100 | **NOT VERIFIED** |
| Object key layout | `releases/{uuid}/…` | **VERIFIED** | same layout | **VERIFIED** (design) |
| KV key | `pub:{parent_host}:{slug}` | `pub:gosme.my:…` live | `pub:gosme.my:…` prod | staging keys **must migrate** to `pub:staging.gosme.my:…` on parent change |

**Separation enforcement:** PHP uses **one** bucket and **one** KV id from env (`CloudflarePublishDeliveryConfig`) — separation is **NOT CONFIGURED** in code; it is **env-per-deployment** only. Wrong env on production = **BLOCKED** risk (staging bucket default in `site-publishing.php`).

---

## 6. Laravel environment separation matrix

| Variable | Staging API (target) | Staging API (today est.) | Production API (target) | Production API (today) |
|----------|----------------------|--------------------------|----------------------|------------------------|
| `APP_ENV` | `staging` | **NOT VERIFIED** | `production` | **VERIFIED** implied by health |
| `SITE_PUBLISH_PARENT_HOST` | `staging.gosme.my` | likely `gosme.my` | `gosme.my` | default via config → `sites.vividworks.my` if unset |
| `SITE_PUBLISH_PARENT_HOST_STAGING` | `staging.gosme.my` | default `gosme.my` in repo | n/a | n/a |
| `SITE_PUBLISH_PARENT_HOST_PRODUCTION` | n/a | default **`sites.vividworks.my`** in repo | **`gosme.my`** | **NOT CONFIGURED** in repo defaults |
| `SITE_PUBLISH_R2_ENABLED` | `true` (when Phase B) | **NOT VERIFIED** | `true` when ready | **NOT VERIFIED** |
| `SITE_PUBLISH_R2_BUCKET` | staging bucket name | **NOT VERIFIED** | production bucket | **NOT VERIFIED** |
| `SITE_PUBLISH_KV_NAMESPACE_ID` | staging NS id | **NOT VERIFIED** | production NS id | **NOT VERIFIED** |
| `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` | present (names only) | **NOT VERIFIED** | present | **NOT VERIFIED** |

**Related files (VERIFIED paths):**

- `laravel/config/site-publishing.php`
- `laravel/app/Support/SitePublish/Cloudflare/*`
- `docker/entrypoint.sh` — `SITE_PUBLISH_PARENT_HOST` for nginx template
- `laravel/bootstrap/app.php` — `Route::domain('{publishSlug}.'.$publishParent)` (supports dotted parent hosts)

**Data migration note:** `site_publications.parent_host` on staging DB likely contains `gosme.my` for pilot slugs — moving to `staging.gosme.my` requires **republish**, SQL update + KV re-sync, or migration script (**owner approval**; not executed here).

---

## 7. Database migration readiness

| Item | Staging DB | Production DB | Status |
|------|------------|---------------|--------|
| Central PG canonical | `vividworks_staging_db` | `vividworks_production_db` | **VERIFIED** (ops docs) |
| Tables `site_releases`, `site_publications` | pilot docs say migrated on staging | prod migration count low in 4M spot check | **NOT VERIFIED** prod |
| Unique `(parent_host, slug)` | supports prod + staging slugs on **different** parents | same | **VERIFIED** schema |
| Prod customer data safety | staging pilot data | prod F1 / I1 scope | **VERIFIED** policy: no destructive ops in plan |

**Readiness:** Production publish **NOT CONFIGURED** until hub backup + `migrate --force` on vm100 with owner gate (parallel to I1-A6 discipline).

---

## 8. Blockers and unresolved questions

### Blockers

| ID | Blocker | Status |
|----|---------|--------|
| B1 | `*.gosme.my/*` on staging Worker blocks production route | **VERIFIED** |
| B2 | No production R2 / KV / Worker in Cloudflare | **VERIFIED** |
| B3 | Repo defaults: prod parent `sites.vividworks.my`, staging parent `gosme.my` | **VERIFIED** — conflicts owner decision |
| B4 | No `*.staging.gosme.my` DNS or Worker route | **VERIFIED** |
| B5 | Production Laravel publish env + migrations | **NOT VERIFIED** |
| B6 | KV keys + `parent_host` rows assume `gosme.my` for staging pilot | **VERIFIED** — need migration step |

### Unresolved questions (owner / ops)

| ID | Question |
|----|----------|
| Q1 | Universal SSL coverage for `*.staging.gosme.my` — confirm in CF SSL/TLS UI |
| Q2 | Keep pilot URLs `*.gosme.my` during staging migration window, or maintenance notice? |
| Q3 | Republish all staging projects vs one-shot DB `parent_host` update + KV sync |
| Q4 | Production cutover window and customer communication on `gosme.my` |
| Q5 | Enable `SITE_PUBLISH_R2_STRICT` / `KV_STRICT` on production at go-live? |
| Q6 | R2 backup / lifecycle policy for production bucket |

---

## 9. Phase 2 — Target configuration (PREPARED, NOT APPLIED)

> The following are **proposed** diffs for a future implementation PR. **Nothing below has been applied** in this task.

### 9.1 `laravel/config/site-publishing.php` (proposed)

```php
$stagingParent = env('SITE_PUBLISH_PARENT_HOST_STAGING', 'staging.gosme.my');
$productionParent = env('SITE_PUBLISH_PARENT_HOST_PRODUCTION', 'gosme.my');
```

### 9.2 `workers/gosme-site-delivery/wrangler.jsonc` (proposed)

**Staging env:**

```jsonc
"routes": [{ "pattern": "*.staging.gosme.my/*", "zone_name": "gosme.my" }],
"vars": { "PARENT_HOST": "staging.gosme.my", "DELIVERY_MODE": "r2" }
```

**Production env (add):**

```jsonc
"routes": [{ "pattern": "*.gosme.my/*", "zone_name": "gosme.my" }],
"kv_namespaces": [{ "binding": "SLUG_INDEX", "id": "<PRODUCTION_KV_ID>" }],
"vars": { "PARENT_HOST": "gosme.my", "DELIVERY_MODE": "r2" }
```

Deploy script naming: ensure `wrangler deploy --env production` publishes service `gosme-site-delivery-production` (confirm wrangler `name` / env override in implementation).

### 9.3 Coolify staging API env (proposed, names only)

- `SITE_PUBLISH_PARENT_HOST=staging.gosme.my`
- `SITE_PUBLISH_R2_BUCKET=vividworks-site-releases-staging`
- `SITE_PUBLISH_KV_NAMESPACE_ID=<existing staging id>`

### 9.4 vm100 production API env (proposed, names only)

- `SITE_PUBLISH_PARENT_HOST=gosme.my`
- `SITE_PUBLISH_R2_BUCKET=vividworks-site-releases-production`
- `SITE_PUBLISH_KV_NAMESPACE_ID=<new production id>`
- `SITE_PUBLISH_R2_ENABLED=true` (only after smoke)

### 9.5 Cloudflare (proposed, requires approval before create)

- Create R2 `vividworks-site-releases-production`
- Create KV namespace e.g. `vividworks-gosme-publish-production`
- Deploy `gosme-site-delivery-production`
- DNS: `*.staging.gosme.my` → `192.0.2.1` proxied (before staging route test)
- Later: attach `*.gosme.my/*` to **production** Worker only after staging off old route

### 9.6 Traefik (optional Phase A fallback)

Staging Phase A on Coolify used `*.gosme.my` — after Worker migration, Traefik `vividworks-gosme-publish.yaml` is fallback only; update parent patterns if ever needed for emergency rollback.

---

## 10. Phase 3 — Migration sequence (do not execute in Phase 1)

**Principle:** Staging moves to `*.staging.gosme.my` **before** production takes `*.gosme.my/*`.

| Step | Action | Rollback |
|------|--------|----------|
| **0** | Owner sign-off this plan + SSL check `*.staging.gosme.my` | — |
| **1** | Hub DB backup (staging); document R2/KV state | Restore backup |
| **2** | Add DNS `*.staging.gosme.my` → `192.0.2.1` proxied | Remove DNS record |
| **3** | Add Worker route `*.staging.gosme.my/*` → **staging** script; set `PARENT_HOST=staging.gosme.my`; deploy staging Worker | Revert wrangler + deploy; delete route |
| **4** | Update Coolify env `SITE_PUBLISH_PARENT_HOST=staging.gosme.my`; redeploy API container | Restore env + redeploy |
| **5** | Update `site_publications.parent_host` + KV: run `SitePublishKvIndex::syncIfEnabled` per row (or republish test project) | Restore DB from backup; KV sync old keys |
| **6** | Staging acceptance (§12) on `https://{slug}.staging.gosme.my` | Keep `*.gosme.my` route until pass |
| **7** | Remove or re-point `*.gosme.my/*` from staging Worker (route delete / pattern change) | Re-attach staging route (emergency) |
| **8** | Create prod R2 + KV; deploy `gosme-site-delivery-production` **without** `*.gosme.my` route initially | Delete prod script |
| **9** | vm100: migrate publish tables; set production env; deploy Laravel | Restore DB dump; disable R2 |
| **10** | Smoke: publish on prod API → prod bucket/KV (no public route yet) | Disable flags |
| **11** | **Cutover window:** attach `*.gosme.my/*` → production Worker; confirm DNS still `192.0.2.1` | Re-attach route to staging + restore DNS Phase A if needed |
| **12** | Production acceptance (§11); monitor logs | Execute production rollback plan |

---

## 11. Rollback plan (by stage)

| Stage | Symptom | Rollback |
|-------|---------|----------|
| Staging DNS/route | `*.staging.gosme.my` broken | Remove new DNS/route; keep `*.gosme.my` staging Worker |
| Staging parent_host | Wrong URLs in API | Revert env + DB `parent_host` + KV sync |
| Staging off `*.gosme.my` too early | Pilot URLs 404 | Re-bind `*.gosme.my/*` to staging Worker |
| Production route | Customer sites wrong release | KV sync from DB; rollback publication API |
| Production route | Total edge failure | Point `*.gosme.my` DNS to VPS Phase A + Traefik (if still configured) |
| DB migrate prod | API errors | Hub restore pre-migrate dump (owner decision) |

Reference: `GOSME-PHASE-B-CUTOVER-2026-12-11.md` (staging Phase A/B rollback patterns).

---

## 12. Production cutover checklist (future)

- [ ] Staging verified on `*.staging.gosme.my` only; staging **not** on `*.gosme.my/*`
- [ ] Production R2 + KV created; ids in wrangler + vm100 env
- [ ] `gosme-site-delivery-production` deployed; bindings verified
- [ ] Hub backup; `site_*` migrations on `vividworks_production_db`
- [ ] vm100 env: production bucket/KV/parent_host; no staging ids
- [ ] Test publish → prod R2 + KV (`pub:gosme.my:{slug}`)
- [ ] Owner-approved window: route `*.gosme.my/*` → production Worker
- [ ] curl production customer URL + rollback + unpublish
- [ ] Strict mode policy applied if approved
- [ ] Post-cutover: update ops docs + remove misleading DNS comment on staging Worker

---

## 13. Staging acceptance checklist (after staging migration)

- [ ] DNS `*.staging.gosme.my` proxied
- [ ] Worker route `*.staging.gosme.my/*` + `PARENT_HOST=staging.gosme.my`
- [ ] `api-staging` returns `site_url` `https://{slug}.staging.gosme.my/`
- [ ] Publish → R2 staging bucket → browse **200** + `X-Vividworks-Release-Id`
- [ ] Rollback changes KV + headers
- [ ] Unpublish → JSON 404 from Worker
- [ ] `https://spae2e-demo.gosme.my/` **no longer** served by staging Worker (after step 7)
- [ ] No staging env vars reference production bucket/KV

---

## 14. Operations requiring further owner approval

| # | Operation |
|---|-----------|
| A1 | Create R2 bucket production |
| A2 | Create KV namespace production |
| A3 | Deploy / update Workers and **change zone routes** |
| A4 | DNS create/change on `gosme.my` |
| A5 | Coolify env change + container redeploy (staging API) |
| A6 | vm100 env change + Laravel deploy |
| A7 | `php artisan migrate --force` on `vividworks_production_db` |
| A8 | Bulk update `site_publications.parent_host` on staging |
| A9 | Production cutover window on `*.gosme.my/*` |
| A10 | Purchase/additional Cloudflare zones or services |

---

## 15. Files inspected (this task)

| Path / source |
|---------------|
| `workers/gosme-site-delivery/wrangler.jsonc` |
| `workers/gosme-site-delivery/src/index.ts` |
| `workers/gosme-site-delivery/src/slug.ts` |
| `workers/gosme-site-delivery/package.json` |
| `laravel/config/site-publishing.php` |
| `laravel/app/Support/SitePublish/Cloudflare/*.php` |
| `laravel/app/Support/SitePublish/SitePublicationActivator.php` |
| `laravel/app/Support/SitePublish/SitePublishHost.php` |
| `laravel/bootstrap/app.php` |
| `laravel/database/migrations/2026_12_11_*_site_*.php` |
| `docker/entrypoint.sh`, `docker/nginx/site-publish.conf.template` |
| `docs/operations/GOSME-PRODUCTION-READINESS-AUDIT-2026-12-12.md` |
| `docs/operations/AGENT-AUDIT-GOSME-PUBLISH-12H-2026-12-11.md` |
| `docs/operations/GOSME-PHASE-B-CUTOVER-2026-12-11.md` |
| Cloudflare API (read-only): DNS, routes, R2, KV, workers |
| HTTP curl: `spae2e-demo.gosme.my`, `spae2e-demo.staging.gosme.my`, API health endpoints |

---

## 16. Recommended next implementation step

After owner approves this plan:

1. **Implement staging relocation first** (DNS `*.staging.gosme.my`, Worker route + `PARENT_HOST`, Laravel/Coolify env, KV/`parent_host` data fix) and complete **§13** acceptance **without** touching production route `*.gosme.my/*` until staging is green on the new hostname.  
2. Then provision **production-only** Cloudflare resources and vm100 publish stack per **§12**.  
3. Schedule **route transfer** `*.gosme.my/*` → production Worker in a named cutover window.

**Do not start implementation until explicit owner approval.**

---

**Prepared by:** Cursor Cloud Agent (read-only)  
**Status:** Plan complete — no remote mutations, no git commit in this task.