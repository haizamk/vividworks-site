# I4.10B — Production deployment & timeout preparation (vm100)

**Status:** Planning runbook — originally prepared as planning and read-only verification; **do not execute** mutating steps for **Gate 2** or **Gate 3** without separate owner authorization (§G).  
**Date:** 8 December 2026 (Asia/Kuala_Lumpur)  

**Post–Gate-1 note (9 December 2026 MYT):** **Gate 1** (production code deploy and vm100 host timeout alignment) has been **executed** and is recorded in [PMR v1.10](../governance/VIVIDWORKS-PROJECT-MASTER-RECORD-v1.10-2026-12-09.md) and [I4.10C.1](./I4-10C1-HOST-TIMEOUT-ALIGNMENT-2026-12-09.md). **Gate 2** (production forwarding configuration) and **Gate 3** (one controlled production W1 test) remain **conditional**, **unauthorized**, and **not executed** by this document alone.
**Based on:** [I4.10A production readiness audit](./I4-10A-PRODUCTION-READINESS-AUDIT-2026-12-08.md) (agent run, 8 Dec 2026)  
**Host:** vividworks-vm100 — `https://api.vividworks.my`  
**App path:** `/var/www/vividworks-api`  
**Deploy model:** **Tar from `git archive`** (not Coolify; not Docker on vm100)

---

## Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-12-08 | Initial plan from I4.10A findings |

---

## A. Target commit (I4 synchronous integration)

### Recommended deploy ref

| Item | Value |
|------|--------|
| **Recommended** | **`327e9e0a77205d97b24b00e53939060ca76245c1`** (`origin/main` at I4.10B planning) |
| **Minimum I4 feature merge** | **`3078ae1fd25feef2da8fd8e85215d0c23764df40`** — merge PR #49 “I4 synchronous W1 Design Agent invoke path” |
| **Current production (I4.10A)** | **`774e68a`** (inferred) — I3 G5 only; **no** I4 sync classes |

### Evidence that the ref contains I4 sync (verify before deploy)

Run on a trusted checkout (no production access required):

```bash
cd vividworks-site
git fetch origin main
COMMIT=327e9e0a77205d97b24b00e53939060ca76245c1
git cat-file -t "$COMMIT"
test "$(git merge-base --is-ancestor 3078ae1 "$COMMIT"; echo $?)" = 0

for f in \
  laravel/app/Support/DesignAgent/HttpDesignInvokeStub.php \
  laravel/app/Support/DesignAgent/DesignAgentInvokeConfiguration.php \
  laravel/app/Support/DesignAgent/DesignAgentHttpLimits.php \
  laravel/app/Support/DesignAgent/DesignAgentSyncResponseRules.php \
  laravel/app/Support/DesignSyncInvokeApplier.php; do
  git cat-file -e "$COMMIT:$f" && echo "OK $f"
done

git show "$COMMIT":laravel/app/Providers/AppServiceProvider.php | grep -q isForwardingEnabled && echo OK AppServiceProvider_forwarding_gate
```

**Functional scope in tree (PR #49 + follow-ups on `main`):**

- `DesignInvokeStub` → `HttpDesignInvokeStub` when `DesignAgentInvokeConfiguration::isForwardingEnabled()`.
- W1 sync response parsing (`DesignAgentSyncResponseRules`, semantic gate, `DesignSyncInvokeApplier`).
- HTTP client timeout via `DesignAgentHttpLimits` / `VIVIDAI_DESIGN_AGENT_TIMEOUT` (default **120** in config; production target **360** in §B).
- PHPUnit coverage: `DesignAgentSyncInvokeTest`, `HttpDesignInvokeStubTest`, etc. (CI on `main`; not run on vm100 by this runbook until authorized).

**Note:** Commit **`5aea71e` / `327e9e0`** also change **`docker/php`**, **`docker/nginx`** (Coolify staging image). vm100 **does not** consume those files unless operators **manually mirror** values into host PHP-FPM and nginx (§B).

---

## B. Production timeout configuration matrix (vm100)

Staging reference (Coolify container, I4.9): W1 OpenRouter **270s**, Laravel **360s**, PHP **540s**, FPM **630s**, nginx **720s**, Traefik **810s** (not on vm100).

| Layer | Staging reference | vm100 today (I4.10A) | **Proposed vm100** | Justification |
|-------|-------------------|----------------------|--------------------|---------------|
| W1 OpenRouter (n8n) | 270 s | N/A until forward | **270 s** (unchanged on n8n) | Already set in I4.9B; production forward is a later gate. |
| Laravel `VIVIDAI_DESIGN_AGENT_TIMEOUT` | 360 s | **120** (default) | **360 s** | Must exceed W1 nominal ~270s; matches staging I4.9D ceiling. Set in `.env` only at **Gate 2** or with code deploy if owner bundles env (§10). |
| PHP `max_execution_time` | 540 s | **30** (`/etc/php/8.4/fpm/php.ini`) | **540 s** | Must exceed Laravel 360s + teardown; mirrors `docker/php/vividworks.ini` on staging. |
| PHP-FPM `request_terminate_timeout` | 630 s | **0** (unset) | **630 s** | Hard stop above PHP ini; mirrors `docker/php/www.conf`. |
| nginx `fastcgi_read_timeout` | 720 s | **unset** (~60s default) | **720 s** | Must exceed FPM; apply on API vhost PHP handling. |
| Cloudflare → origin | Not applicable on staging VPS path | **VERIFIED DNS-ONLY** — confirmed by I4.10B.1 on 9 December 2026 | **Owner verify** | Production API DNS remains **DNS-only** (`proxied: false`). Orange-cloud may impose **~100s** (or plan-specific) proxy timeouts → risk of **524** before origin for long synchronous W1 if proxying were enabled. |
| Traefik | 810 s | **N/A** | **N/A** | vm100: Cloudflare → nginx only. |

### Proposed host files (vm100 — execute only under Gate 1 + operator auth)

**1. PHP-FPM drop-in** (preferred over editing stock `php.ini`):

Path: `/etc/php/8.4/fpm/conf.d/99-vividworks-long-running.ini`

```ini
; VividWorks W1 sync ceiling alignment (I4.10B). Owner-approved maintenance only.
max_execution_time = 540
```

**2. PHP-FPM pool** — edit `/etc/php/8.4/fpm/pool.d/www.conf` (or drop-in if your distro supports it):

```ini
request_terminate_timeout = 630
```

**3. nginx** — edit `/etc/nginx/sites-available/vividworks-api`, inside `location ~ \.php$ { ... }`:

```nginx
fastcgi_read_timeout 720s;
```

Optional (defence in depth for large W1 JSON): `fastcgi_buffers` unchanged unless measured issues.

**4. Laravel** — in `/var/www/vividworks-api/.env` (**not** in git):

```env
VIVIDAI_DESIGN_AGENT_TIMEOUT=360
```

Do **not** set `VIVIDAI_DESIGN_AGENT_URL` / `HEADER` / `TOKEN` until **Gate 2**.

**5. Apply order (maintenance window):** backup nginx vhost → edit PHP → `php-fpm` configtest → edit nginx → `nginx -t` → **`systemctl reload php8.4-fpm`** → **`systemctl reload nginx`** → record SHA256 of changed files.

**Read-only verification (before/after, no reload):**

```bash
grep -E '^max_execution_time' /etc/php/8.4/fpm/php.ini /etc/php/8.4/fpm/conf.d/*.ini 2>/dev/null
grep request_terminate_timeout /etc/php/8.4/fpm/pool.d/www.conf
grep fastcgi_read_timeout /etc/nginx/sites-available/vividworks-api
cd /var/www/vividworks-api && php artisan tinker --execute="echo App\Support\DesignAgent\DesignAgentHttpLimits::timeoutSeconds();"
```

---

## C. Pre-deployment backup runbook (Central PG)

Pattern from [I3 production execution](../foundation-identity/I3-PRODUCTION-EXECUTION-2026-12-08.md) and [I2 G6](../foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md).

### C.1 When to dump

| Scenario | Dump required? |
|----------|----------------|
| **Code-only I4 deploy** (migrations remain 12) | **Recommended** — same standard as I3 G5 before any vm100 code change |
| **Any `php artisan migrate --force`** | **Mandatory** immediately before migrate |

### C.2 PostgreSQL dump (on Central PG hub — not on vm100 app host)

**Do not log credentials.** Use hub SSH (`CURSOR_CENTRAL_PG_SSH_*`) per infrastructure docs.

```bash
TS="$(date -u +%Y%m%dT%H%M%SZ)"
DUMP="/var/backups/vividworks/pre-i4-10-prod-${TS}.dump"
sudo -u postgres pg_dump -Fc vividworks_production_db -f "$DUMP"
sudo sha256sum "$DUMP" | sudo tee "${DUMP}.sha256"
ls -la "$DUMP" "${DUMP}.sha256"
```

### C.3 Integrity verification

```bash
# On hub:
sha256sum -c "${DUMP}.sha256"
sudo -u postgres pg_restore -l "$DUMP" | head -20   # list only; no restore
```

Record in execution log: **path**, **size**, **SHA-256**, **UTC timestamp**, **migration count** on vm100 before deploy (`php artisan migrate:status`).

### C.4 Retention

| Location | Policy |
|----------|--------|
| Hub `/var/backups/vividworks/` | Keep with existing ops practice; prior dumps: `pre-i2-g6-*`, `pre-i3-g5-*` |
| Restic (OVH) | **NOT VERIFIED** in this plan — confirm hub timer separately (4M ops) |

### C.5 Recovery (owner decision only)

1. Stop traffic or enable maintenance (owner policy).  
2. Restore DB: `pg_restore` into `vividworks_production_db` per hub runbook (destructive — **separate authorization**).  
3. Redeploy prior Laravel tree (§F).  
4. `GET /api/health` → 200.

**I4 code-only rollback:** DB restore **not** required if migrations did not run.

---

## D. Tar deployment runbook (vm100)

Based on [I2](../foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md) and [I3](../foundation-identity/I3-PRODUCTION-EXECUTION-2026-12-08.md) production execution.

### D.1 Preconditions (read-only)

| Check | Pass |
|-------|------|
| Owner **Gate 1** authorization recorded | ☐ |
| Target commit SHA verified (§A) | ☐ |
| Hub dump complete (§C) | ☐ |
| `GET https://api.vividworks.my/api/health` → 200 | ☐ |
| vm100 migration count **12** (if not migrating) | ☐ |

### D.2 Build artifact (operator workstation or CI with git)

```bash
COMMIT=327e9e0a77205d97b24b00e53939060ca76245c1
git fetch origin main
git archive --format=tar "$COMMIT" laravel | gzip -9 > "/tmp/vividworks-laravel-${COMMIT:0:7}.tar.gz"
sha256sum "/tmp/vividworks-laravel-${COMMIT:0:7}.tar.gz"
```

### D.3 Transfer and extract (vm100)

**Preserve `.env`** — do not overwrite.

```bash
APP=/var/www/vividworks-api
TS="$(date -u +%Y%m%dT%H%M%SZ)"
BK="/home/<deploy-user>/backups/vividworks-production/pre-i4-10-code-${TS}"
mkdir -p "$BK"
sudo cp -a "$APP/.env" "$BK/.env"
sudo tar -czf "$BK/laravel-tree.tgz" -C "$APP" .

cd "$APP"
# From transferred archive on vm100:
gzip -dc /tmp/vividworks-laravel-327e9e0.tar.gz | sudo tar -xf - --strip-components=1
sudo cp -a "$BK/.env" "$APP/.env"
```

**Critical:** Always use **`--strip-components=1`** so files land in `$APP` directly, not `$APP/laravel/` (I3 ops note).

### D.4 Dependencies and Laravel maintenance

```bash
cd /var/www/vividworks-api
composer install --no-dev --no-interaction --prefer-dist
php artisan migrate --force    # ONLY if owner approved migrations; I4.10 expects **skip** (still 12)
php artisan config:clear
php artisan route:clear
php artisan view:clear
# Do NOT run config:cache unless owner standardizes it; prod today has no config cache file.
sudo systemctl reload php8.4-fpm
```

### D.5 Ownership and permissions

```bash
sudo chown -R <deploy-user>:www-data /var/www/vividworks-api
sudo find /var/www/vividworks-api/storage /var/www/vividworks-api/bootstrap/cache -type d -exec chmod 775 {} \;
sudo find /var/www/vividworks-api/storage /var/www/vividworks-api/bootstrap/cache -type f -exec chmod 664 {} \;
```

(Replace `<deploy-user>` with actual vm100 deploy account from I4.10A.)

### D.6 Record deployed SHA

Create **`$APP/DEPLOYED_COMMIT.txt`** (operator-maintained):

```text
327e9e0a77205d97b24b00e53939060ca76245c1
deployed_utc=YYYY-MM-DDTHH:MM:SSZ
gate=i4-10-prod-code
```

### D.7 Deployment order summary

1. §C backup on hub  
2. §B timeout changes (if bundled in Gate 1) **or** code first then timeouts — **recommended:** timeouts **before** first long request; **minimum:** timeouts before Gate 3  
3. §D tar + composer  
4. Cache clear + FPM reload  
5. §E verification  
6. **Do not** set W1 forwarding env until Gate 2  

---

## E. Post-deployment verification (no W1 invocation)

### E.1 Health and identity

```bash
curl -sS -o /dev/null -w '%{http_code}\n' https://api.vividworks.my/api/health
cd /var/www/vividworks-api
php artisan migrate:status | tail -5
test -f app/Support/DesignAgent/HttpDesignInvokeStub.php && echo I4_STUB=YES
php artisan tinker --execute="echo class_exists(App\Support\DesignAgent\DesignAgentInvokeConfiguration::class)?'forwarding_class=YES':'NO';"
php artisan tinker --execute="echo App\Support\DesignAgent\DesignAgentInvokeConfiguration::isForwardingEnabled()?'FORWARDING_ON':'FORWARDING_OFF';"
```

**Expect after Gate 1 only:** `FORWARDING_OFF` (URL/header/token still empty).

### E.2 I3 authentication and ownership (HTTP — no live W1)

Adapt [`docs/infrastructure/scripts/i3-staging-b1-b6-acceptance.sh`](../infrastructure/scripts/i3-staging-b1-b6-acceptance.sh):

- Set `BASE=https://api.vividworks.my`
- Use vm100 `CURSOR_VM100_SSH_*` for test-user email verification (same pattern as I3 G5)
- **B1–B4, B6:** required
- **B5:** expect **200** with `delivery_classification: unknown` (stub) while forwarding **off** — **must not** require `sync_completed`

**Prohibited in Gate 1 verification:** `VIVIDAI_DESIGN_AGENT_*` SET; any request that triggers outbound W1.

### E.3 I4 binding (on-server)

```bash
php artisan tinker --execute="
\$s = app(App\Support\DesignAgent\DesignInvokeStub::class);
echo get_class(\$s);
"
```

**Expect:** `App\Support\DesignAgent\UnknownDesignInvokeStub` when forwarding off.

### E.4 Callback authentication

B6 from I3 script: wrong/missing callback token → **401**; valid token + invalid body → **not 401**.

### E.5 PHPUnit (optional, on vm100 — owner choice)

```bash
cd /var/www/vividworks-api
composer install --dev   # only if owner allows dev deps on prod temporarily
./vendor/bin/phpunit --filter 'I3DesignGenerationAuthTest|DesignAgentSyncInvokeTest' 
```

**Prefer:** run full `laravel` CI on `327e9e0` in GitHub/Origin **before** deploy; vm100 PHPUnit is **READY WITH CONDITIONS**.

### E.6 Minimum test set (no W1)

| # | Test | Expected |
|---|------|----------|
| 1 | `GET /api/health` | 200 |
| 2 | I3 B1 anonymous POST design-generations | 401 |
| 3 | I3 B2–B4 | 403 |
| 4 | I3 B5 own project (forwarding off) | 200, `unknown` / stub |
| 5 | I3 B6 callback | 401/401/422 pattern |
| 6 | `HttpDesignInvokeStub.php` exists | YES |
| 7 | `isForwardingEnabled()` | false |
| 8 | `migrate:status` | 12/12 Ran (if no new migrations) |
| 9 | Laravel timeout config | 360 **only if** `.env` updated in Gate 1/2 |

---

## F. Rollback procedure

### F.1 Code rollback (preferred first step)

1. Restore hub dump **only if** DB was migrated or corrupted.  
2. Redeploy previous known-good archive, e.g. **`774e68a`** (I3-only):

```bash
git archive 774e68a laravel | gzip -9 > /tmp/vividworks-laravel-774e68a.tar.gz
# Repeat §D extract with --strip-components=1; restore .env from backup
composer install --no-dev
php artisan config:clear && php artisan route:clear
sudo systemctl reload php8.4-fpm
```

3. Verify `GET /api/health` → 200 and I3 B1 → 401.

### F.2 Environment restoration

- Restore `$BK/.env` from pre-deploy backup if `.env` was touched.  
- Remove `VIVIDAI_DESIGN_AGENT_*` if Gate 2 was applied in error.  
- **Never** commit `.env` to git.

### F.3 Timeout / nginx rollback

- Restore vhost and PHP files from `pre-i4-10-code-*` or A4.31 backup directory pattern.  
- `nginx -t` && `systemctl reload nginx`; `php-fpm` reload.

### F.4 Database recovery conditions

| Condition | Action |
|-----------|--------|
| Code-only I4 deploy, migrate skipped | DB rollback **not** required |
| Failed migrate mid-batch | **Stop** — restore §C dump; owner decision |
| Data corruption | Restore §C dump — **separate authorization** |

### F.5 Service recovery verification

- Health 200  
- Migration count matches expectation  
- No elevated SQL errors in `storage/logs/laravel.log` (redacted review)

---

## G. Future authorization gates (explicit separation)

| Gate | Scope | Allowed | Out of scope |
|------|--------|---------|--------------|
| **Gate 1 — Production code + vm100 timeout stack** | Tar deploy `327e9e0` (or owner-pinned SHA ≥ `3078ae1`); PHP/FPM/nginx limits per §B; `VIVIDAI_DESIGN_AGENT_TIMEOUT=360` optional; **`VIVIDAI_DESIGN_AGENT_URL/HEADER/TOKEN` remain EMPTY** | I3 B1–B6; I4 classes present; forwarding **off** | W1/OpenRouter calls; `sync_completed` live test |
| **Gate 2 — Production forwarding configuration** | Set the three `VIVIDAI_DESIGN_AGENT_*` vars (paired with n8n Header Auth); reload FPM | Config-level `isForwardingEnabled()` true | No design-generation POST until Gate 3 |
| **Gate 3 — One controlled production W1 test** | Single `POST /api/ai/design-generations`; owner OpenRouter authorization | Mirror I4.9D evidence rules | No second request; no W2 activation |

**Production W1 owner authorization:** **BLOCKED** until Gates 1–3 are explicitly granted in sequence.

---

## H. Readiness classification (I4.10B planning)

| Deliverable | Status | Notes |
|-------------|--------|-------|
| **A. Target commit identified** | **READY** | `327e9e0` recommended; `3078ae1` minimum I4 merge |
| **B. Timeout matrix** | **READY WITH CONDITIONS** | Values defined; **Cloudflare origin timeout NOT VERIFIED** |
| **C. Backup runbook** | **READY** | Matches I2/I3 hub pattern |
| **D. Tar deploy runbook** | **READY** | Documented procedure from I2/I3 |
| **E. Post-deploy verification** | **READY** | I3 script + on-server I4 checks; no W1 |
| **F. Rollback procedure** | **READY WITH CONDITIONS** | Code rollback clear; DB restore owner-gated |
| **Gate 1 execution** | **BLOCKED** | Awaiting owner authorization |
| **Gate 2 forwarding** | **BLOCKED** | Not configured on prod (I4.10A) |
| **Gate 3 live W1 test** | **BLOCKED** | Not authorized |
| **vm100 current state** | **BLOCKED** | Pre-I4 code; 30s PHP; no nginx fastcgi timeout |

---

## H.1 Post–Gate-1 status (9 December 2026 MYT)

The status table in §H is a planning-time snapshot dated 8 December 2026. It records the readiness position before Gate 1 execution and must not be interpreted as the current production state.

| Item | Status after I4.10C / I4.10C.1 |
|------|--------------------------------|
| Gate 1 code deployment (`327e9e0a77205d97b24b00e53939060ca76245c1`) | **COMPLETE** — see PMR v1.10 |
| vm100 host timeout alignment (360/540/630/720 seconds) | **COMPLETE** — I4.10C.1 PASS |
| Gate 2 production forwarding | **NOT APPLIED** |
| Gate 3 production W1 live test | **NOT AUTHORIZED** |

This subsection records the post-execution status only. It does not authorize Gate 2, Gate 3, production forwarding changes, W1 invocation or OpenRouter usage.

---

## I. Scope attestation (I4.10B)

This document is **planning only**. The I4.10B preparation task performed:

- Read-only git inspection (`327e9e0`, `3078ae1`, `774e68a`)
- Read-only review of I2/I3 production execution docs and staging docker reference files
- **No** production deploy, **no** `.env` changes, **no** service reload, **no** migrations, **no** W1/OpenRouter/design-generation/callback calls, **no** W2 activation, **no** DNS/Cloudflare changes

**Stop:** Proceed to **Gate 1** execution only under separate owner authorization (I4.10C or equivalent).
