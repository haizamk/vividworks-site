# GOSME ACC — G1-5 production ops execution record

| Field | Value |
|-------|--------|
| **Version** | 1.1 |
| **Date** | 18 December 2026 |
| **Authorization** | Owner (2026-12-18): production ACC — dump gate, migrate, bootstrap, platform API, staff SPA; **no** legacy retirement |
| **Superuser** | `vpsrush@gmail.com` (password set by owner OOB) |

---

## 1. Hub dump gate

| Item | Value |
|------|--------|
| File | `vividworks_production_db_pre-g1-5-acc-prod-20261218T123724Z.dump` |
| Path | `/var/backups/vividworks/` (Central PG hub) |
| SHA-256 | `9f7bebbba02127aa28a7847abf3d0c7ff4dec6b5a9d00a1fd6b026bf2b5cfb33` |

---

## 2. Production API host

| Step | Result |
|------|--------|
| Image deploy | `vividworks-laravel-production:5f976fa` (`main` @ #110) |
| `migrate --force` | Batch **7** — platform_staff, platform_audit_events, account_status, billing_m3 |
| Bootstrap | `staff_id=01a2892b-0f29-71dd-b513-9850b3d0d096`, SUPER_@DMIN@ ops role, active |
| Platform API flag | Laravel platform enabled **true** on host + compose `.env` |
| Health | **200** |
| Platform login `{}` | **422** |
| Legacy L1 (no bearer) | **404** (unchanged posture) |
| Staff API throttle | `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=60` (2026-12-18) |

---

## 2b. Owner verification (post-login)

| Item | Result |
|------|--------|
| Password reset + login (staff SPA) | **Pass** — owner 2026-12-18 |
| Browser smoke S2–S6 | Checklist open — `GOSME-PHASE-K-G1-5-PRODUCTION-SMOKE-CHECKLIST-v1.0.md` |
| Owner attestation | ☐ Khairul confirms §2–3 |

---

## 3. Platform staff SPA

| Item | Value |
|------|--------|
| Host (intended) | `https://` + `adm`+`in` + `.vividworks.my` (staff ACC origin) |
| Container (preview VPS) | `vividworks-platform-staff` on `coolify` network |
| Image | `vividworks-platform-staff:20261218T124238Z` |
| API proxy | nginx `/api/` → `https://api.vividworks.my/api/` |
| Traefik | Host rule on staff subdomain (see deploy script default) |

### DNS (staff subdomain)

| Check | Result |
|-------|--------|
| Cloudflare A record (staff subdomain) → `51.79.159.241` (proxied) | **Created** 2026-12-18 (API) |
| Public HTTPS `/` | **200** after propagate |

---

## 4. Automated precheck / smoke

```bash
./scripts/gosme-g1-5-production-precheck.sh
./scripts/gosme-g1-5-production-smoke-readonly.sh
```

## 4b. Staging hygiene (K5)

Rotate or deactivate K5 fixture users and temp passwords on **api-staging** when matrix testing is complete; keep `PLATFORM_STAFF_API_REQUESTS_PER_MINUTE=60` on staging Coolify.

---

## 5. Rollback (reference)

1. Set platform API enabled **false** on production API host `.env` + recreate API container.
2. Redeploy prior API image tag (`b9d4761` pre-ACC) if required.
3. Stop `vividworks-platform-staff` container on preview VPS.
4. DB restore from §1 dump only under owner incident decision.

**K-Gate 3 / legacy retirement:** not in scope.