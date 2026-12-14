# GOSME CTA + gosme.my — deploy runbook (post-#90)

**Date (UTC):** 2026-12-14  
**Repo `main` includes:** ENT-FREE-1 (#89), marketing CTA bridge (#90) — tip e.g. `af37c1b`  
**Owner:** Khairul  
**Hosts:** **vm100** (prod API), **Coolify VPS** `51.79.159.241` (marketing Docker + staging API)

Deploy **in this order** so CTAs do not 404 and the API accepts browser calls from `gosme.my`.

---

## 0. Preconditions

| Check | Command / note |
|-------|----------------|
| Git at release commit | `git fetch origin main && git rev-parse origin/main` |
| Agent / local secrets | `CURSOR_VM100_SSH_*`, `VIVIDPREVIEW_SSH_*`, `VIVIDPREVIEW_SSH_USER` — see `AGENTS.md`, `docs/operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md` |
| DNS | `gosme.my` registrar **Spaceship**; authoritative DNS **Cloudflare** — apex (and `vividworks.my`) must route to VPS origin `51.79.159.241` as today |
| Cloudflare Worker | `*.gosme.my` customer sites unchanged — **this runbook is apex SaaS + corporate marketing only** |

---

## 1. Production Laravel API (vm100) — CORS + ENT-FREE-1

**Why:** `laravel/config/cors.php` allows `https://gosme.my` in production; free-plan quotas ship in app code.

From a machine with repo checkout + SSH secrets:

```bash
cd /path/to/vividworks-site
COMMIT="$(git rev-parse origin/main)"
./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$COMMIT"
```

**Default:** builds image on **preview VPS**, transfers to **vm100**, `docker compose up` (`deploy/prod-api-laravel-docker/README.md`).

Optional GHCR path (if configured): `VW_DEPLOY_SOURCE=ghcr VW_GHCR_OWNER=<owner> ./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh "$COMMIT"`

**Verify:**

```bash
curl -fsS https://api.vividworks.my/api/health
curl -sS -D - -o /dev/null -X OPTIONS https://api.vividworks.my/api/register \
  -H 'Origin: https://gosme.my' \
  -H 'Access-Control-Request-Method: POST' | grep -i access-control-allow-origin
# Expect: Access-Control-Allow-Origin: https://gosme.my
```

**Rollback:** previous image tag on vm100 per `GOSME-G-RTO-RUNBOOK-2026-12-12.md` §2 scenario C.

---

## 2. Coolify staging API (optional, staging QA)

Redeploy staging Laravel so `api-staging` matches `main` before prod if you want to test quotas on staging first.

**Script (after prod API image build on same VPS):**

```bash
sudo bash docs/infrastructure/scripts/coolify-staging-api-redeploy.sh <COMMIT_SHA>
```

Tags `vividworks-laravel-production:<COMMIT>` → `cuasxybecmgbxocno5unto0x:<COMMIT>` and `docker compose up -d --force-recreate` in Coolify app dir.

**Verify:** `curl -fsS https://api-staging.vividworks.my/api/health`

---

## 3. GOSME SaaS SPA at `https://gosme.my`

**Why:** `vividworks.my` CTAs open `https://gosme.my/register` (baked after step 4). Apex must serve the same Node/Vite SPA (`/register`, `/login`, `/wizard`, `/studio`).

**Post-deploy verify (apex SPA):**

```bash
./docs/infrastructure/scripts/gosme-saas-prod-build-verify.sh
```

Expect `prod_api_baked=1` after rebuild with `VITE_LARAVEL_API_URL=https://api.vividworks.my` and `VITE_PROD_W1_ENABLED=true` (see `gosme-saas-apex-deploy.sh`). Wizard copy must not hardcode “API staging” on production.

### 3.1 One-time host layout (VPS)

Mirror marketing prod layout (`deploy/production/README.md`):

SSH to the Coolify VPS (`docs/operations/COOLIFY-VPS-SSH-ACCESS-2026-12-05.md`) and create a **dedicated deploy directory** for gosme (parallel to marketing prod).

Create **`production-build.env`** in that directory (values baked at `docker build`):

```bash
VITE_SITE_URL=https://gosme.my
VITE_LARAVEL_API_URL=https://api.vividworks.my
VITE_CONTACT_EMAIL=support@vividworks.my
# Same-origin SaaS — leave empty so CTAs use /register on gosme:
VITE_SAAS_APP_BASE_URL=
VITE_SAAS_LOGIN_URL=
VITE_SAAS_REGISTER_URL=
VITE_SAAS_EDITOR_URL=
```

Traefik/Coolify: route apex **gosme.my** to container (same Dockerfile as marketing). Reuse deploy/production/vividworks-prod-deploy.sh with a **separate** deploy directory from corporate marketing, setting:

- `VIVIDWORKS_PROD_ROUTING_HOST=gosme.my`
- `VIVIDWORKS_PROD_BUILD_ENV` → path to `production-build.env` above
- `VIVIDWORKS_GIT_SHA` / `VIVIDWORKS_RELEASE_TAG` → tagged release (e.g. `gosme-saas/v2026.12.14.1`)

Deploy tarball the same way as marketing (`deploy/production/README.md`); use a distinct container name and image repo in env if you run both apps on one VPS.

`gosme.my` is **not** gated by `VIVIDWORKS_PROD_GO_LIVE` (that gate applies only to `vividworks.my` / `www` in the deploy script).

### 3.2 Verify gosme SaaS

Automated deploy script (on preview VPS):

```bash
sudo bash docs/infrastructure/scripts/gosme-saas-apex-deploy.sh <COMMIT_SHA>
```

**DNS:** Apex `gosme.my` must resolve to the Coolify VPS (or Cloudflare → origin). If DNS is missing, Traefik still serves the app for `Host: gosme.my` on the VPS IP.

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' http://51.79.159.241/ -H 'Host: gosme.my'
curl -fsS -o /dev/null -w '%{http_code}\n' https://gosme.my/register
```

Browser: register flow hits `https://api.vividworks.my` (CORS from step 1).

---

## 4. Marketing `https://vividworks.my` — CTA bake

**Why:** CTAs need `VITE_SAAS_APP_BASE_URL=https://gosme.my` in the **built** image.

### 4.1 Update VPS build env

On the marketing host **`production-build.env`** file (see `deploy/production/README.md`) add or set:

```bash
VITE_SAAS_APP_BASE_URL=https://gosme.my
VITE_LARAVEL_API_URL=https://api.vividworks.my
# … existing VITE_SITE_URL, VITE_CONTACT_EMAIL
```

See `deploy/production/production-build.env.example`.

### 4.2 Tagged release + GitHub Actions (recommended)

```bash
git tag marketing-prod/v2026.12.14.1 origin/main
git push origin marketing-prod/v2026.12.14.1
```

**Actions → “Deploy marketing production (tagged)” → Run workflow:**

| Input | Value |
|-------|--------|
| `ref` | `marketing-prod/v2026.12.14.1` |
| `routing_host` | `vividworks.my` |
| `go_live_approval` | `approved-by-owner` |

GHA already passes `VITE_SAAS_APP_BASE_URL=https://gosme.my` in `production-deploy.yml`.

### 4.3 Manual VPS deploy (alternative)

Same as historical MKT-03: tarball + `vividworks-prod-deploy` script with `VIVIDWORKS_PROD_ROUTING_HOST=vividworks.my` and `VIVIDWORKS_PROD_GO_LIVE=approved-by-owner`.

### 4.4 Verify marketing CTAs

```bash
# After deploy — grep built asset or use browser devtools on homepage hero link:
curl -fsS https://vividworks.my/ | head -c 2000  # HTML shell; hrefs live in JS bundle
```

Manual: **Bina Website Percuma** → `https://gosme.my/register` (not `/akan-datang`).

### 4.5 Executed (2026-12-14 UTC, agent)

| Item | Value |
|------|--------|
| Tag / SHA | `marketing-prod/v2026.12.14.1` → `fb0ce6c` |
| VPS `production-build.env` | `VITE_SAAS_APP_BASE_URL=https://gosme.my` added |
| Release | `20261214T120646Z` / image `vividworks-prod:20261214T120646Z` |
| Health | `https://vividworks.my/api/health` → `ok` |
| CTA bake | JS bundle contains `Starter RM0 di gosme.my` / `Daftar dan mulakan di GOSME` |
| Log | Agent artifact `deploy-step4-marketing-prod.log` |

**DNS / TLS:** see `docs/infrastructure/GOSME-DNS-GOSME-MY-2026-12-14.md` (apex `@` A, Let’s Encrypt).

---

## 5. End-to-end smoke (production)

| Step | URL / action |
|------|----------------|
| Corporate CTA | `https://vividworks.my` → register on gosme |
| Register + verify | prod API + Resend (existing PROD-I1-2 path) |
| Onboarding + project | I2 on prod |
| Design-gen | **Mode B:** prod may stub; real AI on **staging** API if you test OpenRouter separately |
| Publish | existing GOSME publish scripts / dogfood slug |

Optional script: `docs/infrastructure/scripts/prod-i1-i2-gate-e2e.sh` (fresh user).

### 5.1 Executed (2026-12-14 UTC, owner)

| Step | Result |
|------|--------|
| Register on `gosme.my` | **Pass** — new account `haizamk@gmail.com` |
| Member area | **Pass** — signed in after registration flow |
| HTTPS | **Pass** — no browser certificate warning (owner confirm ~12:31 UTC) |

**Gate:** Deploy runbook steps **1–4** + DNS/TLS + prod register path treated **complete** for GOSME CTA go-live smoke.

### 5.2 Automated follow-up (2026-12-14 UTC, post–PR #91 merge)

| Track | Command / check | Result |
|-------|-----------------|--------|
| **I1–I2 API (wizard backend)** | `prod-i1-i2-gate-e2e.sh` with Resend verify (`20261214T124016Z`) | **Pass** — onboard + project + 1× design-gen `200`, `delivery_classification=unknown` (Mode B) |
| **ENT-FREE-1 / OD-3 on prod** | 2nd `POST /api/ai/design-generations` | **422** `quota.generation`; `page_count: 4` → **422** `page_count` 1–3 |
| **PHPUnit (repo)** | `FreePlanDesignGenerationQuotaTest` | **3/3** pass |
| **Publish `*.gosme.my`** | `prod-gosme-pilot-e2e.sh` `GOSME_PILOT_SLUG=prod-i12-gate-20261214t124016z` `KEEP_PUBLISHED=1` | **Pass** — edge **HTTP 200** `https://prod-i12-gate-20261214t124016z.gosme.my/` |
| **Dogfood** | `curl https://vividworks.gosme.my/` | **HTTP 200** (existing sign-off site) |

Artifacts: `/opt/cursor/artifacts/prod-i12-gate-20261214T124016Z.json`, `gosme-pilot-prod-i12.json`.

**UI wizard (`/wizard` on gosme.my):** owner manual **pass** via member area after CTA register (`haizamk@gmail.com`, §5.1); API gate above covers I2/project/create path used by the wizard.

### 5.3 Browser walkthrough + owner tenant publish (2026-12-14 UTC)

| Item | Result |
|------|--------|
| GUI smoke | **Pass** — pilot slug, dogfood, `gosme.my/register`, `vividworks.my` CTA → `https://gosme.my/register`; TLS valid. Artifact video: `walkthrough.webm` (agent). |
| **gosme header CTAs** | **Fixed** — `saasBridge` falls back to `VITE_SITE_URL`; redeploy `gosme-saas-prod:20261214T125123Z` (`main` `59576a4`). Header Log Masuk / Bina no longer `/akan-datang` on apex. |
| **Owner tenant `haizamk@gmail.com`** | Prod user + tenant slug **`khairul-haizam`**; **no `projects` row yet** → publish deferred until wizard creates project + generation with SiteSpec. |

When project + generation exist, publish to owner slug:

```bash
GOSME_PILOT_USER_ID=<user_uuid> \
GOSME_PILOT_PROJECT_ID=<project_id> \
GOSME_PILOT_GENERATION_ID=<generation_uuid> \
GOSME_PILOT_SLUG=khairul-haizam \
GOSME_PILOT_KEEP_PUBLISHED=1 \
./docs/infrastructure/scripts/prod-gosme-pilot-e2e.sh
```

---

## 6. What this runbook does **not** do

| Item | Tracker |
|------|---------|
| Sanctum cookie / `FRONTEND_URL` for gosme | OD-2 engineering **OPEN** |
| First-time Cloudflare apex for `gosme.my` to VPS | Owner DNS if not already |
| Auto-create Coolify “gosme” app in UI | One-time; script assumes Traefik `Host(gosme.my)` |
| Production marketing deploy without owner tag | By design (`production-deploy.yml`) |

---

## Cross-references

- `docs/governance/GOSME-MKT-CTA-BRIDGE-GOSME-2026-12-14.md`
- `deploy/production/README.md`
- `deploy/prod-api-laravel-docker/README.md`
- `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`