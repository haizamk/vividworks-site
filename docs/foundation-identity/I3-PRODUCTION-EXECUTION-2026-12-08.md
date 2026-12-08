# I3 — Production execution (G5)

**Date:** 8 December 2026 (MYT)  
**Owner:** Khairul — «Deploy + smoke» (8 Dec 2026)  
**Target:** `https://api.vividworks.my` (vm100)  
**Deployed commit:** **`774e68a`** (`fix(laravel): always 401 JSON for unauthenticated API guests`)

No passwords, callback tokens, or bearer tokens are recorded in this document.

---

## 1. Preconditions

| Check | Result |
|-------|--------|
| Pre-deploy migrations | **12** |
| Pre-deploy fingerprint | `c1679af` layout (no `ProjectAuthorizer`) |
| `GET /api/health` (pre) | **200** |

---

## 2. Backup (G6 analogue)

| Item | Value |
|------|--------|
| Path | hub `/var/backups/vividworks/pre-i3-g5-20261208T074527Z.dump` |
| Size | 41 428 bytes |
| SHA-256 | `d3a304d8e5453092f58929a6880d93b5d0d0256a96edf520b572ffe2bf4b7414` |
| Method | `sudo -u postgres pg_dump -Fc vividworks_production_db` on Central PG hub |

Prior I2 dump `pre-i2-g6-20261208T051917Z.dump` remains on file.

---

## 3. Deploy

| Step | Result |
|------|--------|
| Artifact | `git archive 774e68a laravel` → vm100 `/var/www/vividworks-api` |
| Extract | **`tar -xf - --strip-components=1`** (corrects `laravel/` prefix) |
| `composer install --no-dev` | **Done** |
| `php artisan migrate` | **Skipped** — count remained **12** |
| `ProjectAuthorizer` | **Present** post-deploy |
| `POST /api/ai/design-generations` | Inside `auth:sanctum` + `verified` |
| `redirectGuestsTo(null)` | **Present** in `bootstrap/app.php` |
| `VIVIDAI_CALLBACK_TOKEN` | **Set** on server (generated; value not logged) |
| `config:clear` / `route:clear` | **Done** |
| `php8.4-fpm` reload | **Done** (`sudo -n systemctl reload`) |

**Ops note:** First tar attempt without `--strip-components=1` nested files under `laravel/`; corrected before smoke.

---

## 4. Production smoke B1–B6

**Run:** `20261208T074657Z`  
**Script:** agent artifact `i3-prod-b1-b6-acceptance.sh` (same pattern as staging `i3-staging-b1-b6-acceptance.sh`, host `api.vividworks.my`, vm100 verify via `CURSOR_VM100_SSH_*`)  
**Evidence:** `/opt/cursor/artifacts/i3-prod-acceptance/i3-b1-b6-results.json`

| # | Scenario | Expected | HTTP | Pass |
|---|----------|----------|------|------|
| B1 | Anonymous invoke | 401 | **401** | ✅ |
| B2 | Unverified user | 403 | **403** | ✅ |
| B3 | Verified, not onboarded | 403 | **403** | ✅ |
| B4 | Foreign `project_id` | 403 | **403** | ✅ |
| B5 | Own `project_id` | 200/202 | **200** (`delivery_classification: unknown`, stub path) | ✅ |
| B6 | Callback auth | 401 / 401 / ≠401 | **401** / **401** / **422** | ✅ |

Smoke test users: Gmail plus-address `vpsrush+i3-g5-*@gmail.com` (email verified via controlled DB update for test only).

---

## 5. Verdict

**I3 production F1 auth gate: PASS** for G5 scope (deploy `774e68a` + B1–B6).

**Out of scope (unchanged):** W2, marketing CTA, design-agent URL/token (live W1 forward), n8n workflow edits, test-user cleanup, I2 E2E user cleanup.

---

## 6. Rollback pointer

| Layer | Action |
|-------|--------|
| Code | Redeploy `c1679af` laravel tree with `--strip-components=1`; preserve `.env` |
| DB | No rollback required for I3 code-only (12 migrations unchanged) |
| Restore | Hub dump `pre-i3-g5-20261208T074527Z.dump` — owner decision only |

---

## 7. Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 1.0 | 2026-12-08 | I3 prod G5 execution record |