# GOSME — G-RTO runbook (recovery time objectives)

**Date (UTC):** 2026-12-12  
**Status:** **DOCUMENTED** — numeric RTO **PROPOSED** (owner sign-off **REQUIRED** for PILOT-SIGNOFF)  
**Scope:** Production GOSME publish stack (vm100 API Docker, nginx, R2/KV, Worker)  
**Related:** OPS-PILOT-1 `G-RTO`, `PUB-ROLLBACK-1-IMPLEMENTATION-REPORT-2026-12-11.md`

---

## 1. Roles and authority

| Action | Who may invoke | Notes |
|--------|----------------|-------|
| Repoint publication / rollback release | **Project owner** via Sanctum API | `POST …/publication/rollback` |
| Unpublish public site | **Project owner** via API | `POST …/publication/unpublish` |
| vm100 Docker image rollback | **Owner / ops** with vm100 SSH | Previous image tag on disk |
| nginx proxy rollback (host PHP-FPM) | **Owner / ops** with vm100 **sudo** | Backups under `/etc/nginx/sites-available/vividworks-api.pre-*` |
| Hub PostgreSQL restore | **Owner only** | Explicit gate; never from agent automation |
| Cloudflare Worker / KV / R2 binding change | **Owner only** | Incident-level; not routine deploy |

---

## 2. Proposed RTO targets (not owner-approved until recorded in I0/governance)

Evidence basis: Day 4 pilot (KV unpublish **~56 s**), Phase B/C deploy logs, staging rollback API tests.

| Scenario | Proposed RTO | Measurement |
|----------|--------------|-------------|
| **A** — Public API `/api/health` down (Docker/nginx) | **30 minutes** | `https://api.vividworks.my/api/health` → **200** |
| **B** — Wrong active release on slug (data intact) | **15 minutes** + **≤60 s** edge | API rollback **200**; edge HTML matches prior release |
| **C** — Unpublish must hide site urgently | **5 minutes** API + **≤60 s** edge | `active_release_id` null; edge **404** |
| **D** — Bad API container image deploy | **45 minutes** | Prior image `docker compose up` + health **200** |
| **E** — Central PG corruption / bad migrate | **4 hours** (maintenance) | Restored DB + health; owner-only |

**Owner:** Replace this table with approved numbers in governance when ready for **PUB-ROLLBACK-1** acceptance.

---

## 3. Procedure A — API stack unhealthy

**Precondition:** Hub dump if considering DB restore (not usually needed for container/nginx).

1. Confirm failure: public + `127.0.0.1:18080` health (see **G-ALERT** §3).
2. **Container recycle (same image):**  
   `cd ~/vividworks-api-docker && export VIVIDWORKS_LARAVEL_IMAGE=<running-tag> && docker compose up -d`
3. **Image rollback:** Load previous tag (keep **2** tags on vm100 per Day 3 policy):  
   `export VIVIDWORKS_LARAVEL_IMAGE=vividworks-laravel-production:<previous-sha>`  
   `docker compose up -d`  
   Verify: `curl -fsS https://api.vividworks.my/api/health`
4. **nginx → host PHP-FPM (last resort):**  
   `deploy/prod-api-laravel-docker/README.md` §Rollback — restore `vividworks-api.pre-proxy-*`, `nginx -t`, reload.  
   Then `docker compose down` in `~/vividworks-api-docker`.

Canonical deploy forward path: `./docs/infrastructure/scripts/deploy-prod-api-docker-image.sh [COMMIT]`

---

## 4. Procedure B — Publication rollback (release pointer)

Immutable files stay on disk; only `active_release_id` changes.

```bash
# Production (Bearer token — project owner)
curl -sS "https://api.vividworks.my/api/projects/{project_id}/releases" \
  -H "Authorization: Bearer $TOKEN"
curl -sS -X POST "https://api.vividworks.my/api/projects/{project_id}/publication/rollback" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"release_id":"<older-release-uuid>"}'
```

Verify edge (allow KV delay):

```bash
curl -sS -o /dev/null -w "%{http_code}" "https://{slug}.gosme.my/"
```

**Staging browse:** `https://demo-{slug}.gosme.my/` — Worker uses staging R2/KV for `demo-*` slugs.

---

## 5. Procedure C — Unpublish

```bash
curl -sS -X POST "https://api.vividworks.my/api/projects/{project_id}/publication/unpublish" \
  -H "Authorization: Bearer $TOKEN"
```

Poll edge until **404** (up to **~60 s** per Day 4).

---

## 6. Procedure D — Worker / edge (read-only diagnosis first)

| Check | Command / location |
|-------|-------------------|
| Worker route | Cloudflare dashboard — `gosme-site-delivery-production`, `*.gosme.my/*` |
| Delivery env header | `curl -I https://{slug}.gosme.my/` → `X-Vividworks-Delivery-Env` |
| Staging prefix | Slug must be `demo-*` for staging bindings |

Worker redeploy is **not** part of routine API deploy; follow repo `workers/gosme-site-delivery/` and owner change control.

---

## 7. Procedure E — Database (owner gate)

1. **Stop** further publishes/migrates.
2. Run hub dump gate (if taking fresh backup):  
   `./docs/infrastructure/scripts/hub-production-db-dump-gate.sh <reason>`
3. Restore from Restic/hub runbook — `docs/infrastructure/CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md` (read-only reference).
4. Re-verify API health and one **staging** smoke before prod publish.

---

## 8. Validation after recovery

```bash
./docs/infrastructure/scripts/validate-gosme-deploy-readiness.sh
./docs/infrastructure/scripts/prod-api-health-watch.sh
# Optional E2E:
./docs/infrastructure/scripts/prod-gosme-docker-publish-smoke.sh
```

---

## 9. References

- `deploy/prod-api-laravel-docker/README.md`
- `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`
- `docs/operations/GOSME-G-ALERT-RUNBOOK-2026-12-12.md`