# GOSME domain separation — migration audit

**Date (UTC):** 2026-12-11  
**Authority:** Owner-approved architecture (`GOSME-PRODUCTION-STAGING-SEPARATION-PLAN-2026-12.md`)  
**Executor:** Cursor Cloud Agent  

---

## 1. Executive summary

| Goal | Status |
|------|--------|
| Production browse `*.gosme.my` → **production** Worker + R2 + KV | **VERIFIED** (route + bindings; no prod publications yet) |
| Staging browse `*.staging.gosme.my` | **PARTIAL** — HTTP **200** via VPS Traefik + Laravel; **HTTPS blocked** (see §4) |
| Separate Workers | **VERIFIED** |
| Separate R2 | **VERIFIED** |
| Separate KV | **VERIFIED** |
| Staging API `parent_host` + KV keys | **VERIFIED** |
| Production Laravel publish stack on vm100 | **LIVE** (R2/KV enabled; smoke slug `gosme-prod-smoke-dec12` — `GOSME-POST-PR83-DEPLOY-2026-12-12.md`) |

---

## 2. Target vs actual (post-migration)

| Resource | Production | Staging |
|----------|------------|---------|
| Parent host | `gosme.my` | `staging.gosme.my` |
| Worker | `gosme-site-delivery-production` v `063f042e-7125-47d4-bd23-278a6dcebd95` | `gosme-site-delivery-staging` v `8c8d66c0-1ea3-465c-951a-c156cadc441d` |
| Route | `*.gosme.my/*` (id `8707d0fe50f9425eb5e6e7e7060737b0`) | `*.staging.gosme.my/*` (id `08031fcf9faf45eb8428f0b7be8ed3e0`) |
| R2 | `vividworks-site-releases-production` (created) | `vividworks-site-releases-staging` |
| KV | `vividworks-gosme-publish-production` (`7b71affcbee8403d8fb2bcd7f6ff9985`) | `vividworks-gosme-publish-staging` (`00c24917…`) |
| API | `api.vividworks.my` | `api-staging.vividworks.my` |

---

## 3. Changes applied

### 3.1 Repository

- `laravel/config/site-publishing.php` — defaults: staging `staging.gosme.my`, production `gosme.my`
- `workers/gosme-site-delivery/wrangler.jsonc` — staging route/parent; production route/KV/R2
- `workers/gosme-site-delivery/test/slug.test.ts` — `staging.gosme.my` host cases

### 3.2 Cloudflare

- Created R2 `vividworks-site-releases-production`
- Created KV `vividworks-gosme-publish-production`
- DNS `*.staging.gosme.my` → **51.79.159.241**, **DNS-only** (interim; see §4)
- DNS `*.gosme.my` → `192.0.2.1` proxied (unchanged; production Worker)
- Deployed both Workers via `wrangler deploy --env staging|production`

### 3.3 Coolify staging API

- `SITE_PUBLISH_PARENT_HOST=gosme.my`, `SITE_PUBLISH_SLUG_PREFIX=demo-` (see §5b)
- Container recreated; image `cuasxybecmgbxocno5unto0x:0d74e6b…` (2026-12-12)
- Pilot publication `demo-spae2e-demo` on `gosme.my`; KV under staging namespace **VERIFIED**

### 3.4 VPS Traefik (interim staging TLS)

- Added `/data/coolify/proxy/dynamic/vividworks-gosme-staging-publish.yaml`  
  `HostRegexp(^\`^[a-z0-9-]+\.staging\.gosme\.my$\`)` → staging API container

### 3.5 Production vm100

- **2026-12-12:** Deployed `main` @ `0d74e6b`; `site_releases` + `site_publications` migrated; publish env set with `SITE_PUBLISH_R2_ENABLED=false`. Details: `GOSME-POST-PR83-DEPLOY-2026-12-12.md`.

---

## 4. SSL / HTTPS blocker (`*.staging.gosme.my`)

| Finding | Status |
|---------|--------|
| Universal SSL on `gosme.my` covers only `gosme.my` + `*.gosme.my` | **VERIFIED** (certificate pack API) |
| Does **not** cover `foo.staging.gosme.my` | **VERIFIED** |
| Advanced Certificate Manager order via API | **BLOCKED** — error 1450 (feature not enabled on zone) |
| Cloudflare-proxied + staging Worker route | **Not usable** until edge cert exists |

**Interim mitigation (applied):**

- `*.staging.gosme.my` DNS **grey-cloud** → VPS; Traefik + Laravel serve **HTTP 200** for pilot (`http://spae2e-demo.staging.gosme.my/`).
- Staging Worker route remains configured for **cutover** after ACM/Total TLS enabled: switch DNS to proxied `192.0.2.1` and rely on Worker+R2+KV.

**Owner action required:** Enable **Advanced Certificate Manager** (or equivalent) for `*.staging.gosme.my`, then re-run Phase B staging cutover per §6.

---

## 5. Verification evidence

| Check | Result |
|-------|--------|
| `curl http://spae2e-demo.staging.gosme.my/` | **200** HTML (Laravel) |
| `curl https://spae2e-demo.staging.gosme.my/` | **FAIL** handshake (expected until ACM or Traefik LE provisions) |
| `curl https://spae2e-demo.gosme.my/` | JSON `Laman belum diterbitkan.` (production Worker; no prod KV entry) |
| KV `pub:staging.gosme.my:spae2e-demo` | **present** (staging namespace) |
| `api-staging` / `api` health | **200** |
| CF routes | production + staging patterns bound to correct scripts |

---

## 5b. Update — `demo-` slug prefix (2026-12-11, no ACM)

ACM declined (paid). Staging pilot moved to **`https://demo-{slug}.gosme.my/`** (Universal SSL).

- Laravel: `SITE_PUBLISH_SLUG_PREFIX=demo-`, `parent_host=gosme.my`
- Edge: `gosme-site-delivery-production` routes `demo-*` slugs to staging R2/KV; header `X-Vividworks-Delivery-Env: staging`
- **VERIFIED:** `https://demo-spae2e-demo.gosme.my/` → **200** + staging env header
- Details: `GOSME-STAGING-DEMO-PREFIX-2026-12-12.md`

Removed orphan Worker route `*.staging.gosme.my/*`.

## 5c. Owner decisions recorded (12 December 2026)

Canonical register: [`GOSME-OWNER-DECISIONS-2026-12-12.md`](../governance/GOSME-OWNER-DECISIONS-2026-12-12.md) — **`demo-{slug}.gosme.my`**, no **`*.staging.gosme.my`**, **OD-8 = N**, Grapes spike-only.

## 6. Follow-up sequence (owner-approved next steps)

1. ~~ACM / `*.staging.gosme.my`~~ — superseded by **`demo-` prefix** (see §5b).
2. ~~**Coolify deploy** staging API with `SitePublishSlug::withPublicationPrefix`~~ — **done** 2026-12-12 (`0d74e6b` image).
3. ~~**Production Laravel:** deploy + migrate + env + hub backup + R2 enable~~ — **done** 2026-12-12.
4. ~~**Production E2E**~~ — **done** 2026-12-12: `https://gosme-prod-smoke-dec12.gosme.my/` **200** (`X-Vividworks-Delivery-Env: production`).
5. ~~**Interim `*.staging.gosme.my`**~~ — Traefik dynamic config removed + DNS deleted (2026-12-12). Staging edge: **`demo-{slug}.gosme.my`** only. Renderer runbook: `VM100-SITESPEC-RENDERER-2026-12-12.md`.

---

## 7. Rollback (if needed)

| Component | Rollback |
|-----------|----------|
| Production route | Re-attach `*.gosme.my/*` to staging Worker (emergency) |
| Staging DNS | Revert to proxied `192.0.2.1` or remove staging publish record |
| Coolify `parent_host` | Restore `gosme.my` + KV resync (restore DB backup preferred) |
| Workers | Redeploy previous wrangler version from git tag |

---

## 8. Related documents

- `GOSME-PRODUCTION-STAGING-SEPARATION-PLAN-2026-12.md`
- `GOSME-PRODUCTION-READINESS-AUDIT-2026-12-12.md`
- `GOSME-PHASE-B-CUTOVER-2026-12-11.md`