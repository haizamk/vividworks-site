# GOSME — Production Stability Report (Day 2)

**Audit timestamp (UTC):** 2026-12-12T06:53:29Z (vm100) · external health curls ~2026-12-12T06:53Z  
**Author:** Cursor Cloud Agent (5-day plan — Day 2, read-only)  
**Repository commit (docs baseline):** `d11406a95c9a9bf72612fb5016939db598600920`  
**Production mutation during this audit:** **None**

---

## 1. Executive summary

| Classification | Count | Headline |
|----------------|-------|----------|
| **STABLE** | 6 | Public prod/staging API health **200**; Docker container **healthy**; cron checks **9/9 health_ok**; no restart loop; nginx **proxy_pass** to `127.0.0.1:18080` confirmed from readable config |
| **WARNING** | 2 | **Observation window** does not yet support 24–48h post-cutover stability claim; container **recreated ~43 min** before audit (image `00352a9`) |
| **INCIDENT** | 0 | — |
| **NOT VERIFIED** | 3 | Host **nginx error/access** logs (sudo required); **staging** runtime/container on Coolify (only public health verified); long-horizon **metrics/Uptime Kuma** history |

**Overall posture for Day 2:** **STABLE with WARNING** — APIs and container healthy now; **defer** “48h stable cutover” sign-off until window elapses without incident.

---

## 2. Deployment / version observed

| Item | Value |
|------|--------|
| **Running image** | `vividworks-laravel-production:00352a94cfb356c2ad000d49ec237d5c1fd04193` |
| **Git commit (image tag)** | **`00352a9`** (matches repo object) |
| **Image created (UTC)** | 2026-12-12T06:08:12Z |
| **Container started (UTC)** | 2026-12-12T06:09:53Z |
| **Container state** | Up, **healthy**, `RestartCount=0` |
| **Ports** | `127.0.0.1:18080->80/tcp` |

**Cutover timeline (from ops evidence, not re-run):**

| Event | Approx. UTC (2026-12-12) | Source |
|-------|--------------------------|--------|
| Phase B Docker cutover | ~05:15–05:50 | `GOSME-POST-PR83-DEPLOY-2026-12-12.md` §7 |
| Phase C image deploy (`00352a9`) | ~06:08–06:10 | This audit + §9 same doc |

---

## 3. Health results

### 3.1 Production API

| Probe | HTTP | Body (non-secret) |
|-------|------|---------------------|
| `https://api.vividworks.my/api/health` (external) | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |
| `http://127.0.0.1:18080/api/health` (vm100) | **200** | Same JSON |
| `prod-api-health-watch.sh` (agent) | **0** | `health_ok` |

### 3.2 Staging API

| Probe | HTTP | Body (non-secret) |
|-------|------|---------------------|
| `https://api-staging.vividworks.my/api/health` (external) | **200** | `{"ok":true,"service":"vividworks-my","storage":"postgres"}` |

Staging **container/logs** were **not** inspected (Coolify host SSH out of scope for this pass); public health is **STABLE**.

### 3.3 GOSME edge (read-only GET, not publish)

| URL | HTTP | Note |
|-----|------|------|
| `https://demo-spae2e-demo.gosme.my/` | **200** | Staging delivery path responsive |

---

## 4. Docker container status (vm100)

```
NAMES                           STATUS                    PORTS
vividworks-laravel-production   Up (healthy)              127.0.0.1:18080->80/tcp
```

| Metric | Value |
|--------|--------|
| CPU (one sample) | ~0.12% |
| Memory | ~40 MiB / 5.8 GiB (~0.67%) |
| Host load | 0.00, 0.00, 0.00 |
| Host uptime | 16 days |

**Application logs (Docker stdout):** Last 80 lines were **`GET /api/health` → 200** from `127.0.0.1` and `172.18.0.1` (nginx bridge). No 5xx observed in sample.

**Laravel file log (`storage/logs/laravel.log`):** Empty or no recent lines in tail sample — **STABLE** (no error flood); long-term retention **NOT VERIFIED**.

**Note:** `docker compose images` from `~/vividworks-api-docker` failed without `VIVIDWORKS_LARAVEL_IMAGE` in shell env; **running container inspect** is authoritative for this audit.

---

## 5. Nginx (read-only)

| Check | Result |
|-------|--------|
| Config file read (`sites-enabled/vividworks-api`) | **STABLE** — `location ^~ /api/ { proxy_pass http://127.0.0.1:18080; }`; TLS LetsEncrypt paths present |
| `nginx -t` | **NOT VERIFIED** — `sudo` password required for agent SSH user |
| `/var/log/nginx/error.log` tail | **NOT VERIFIED** — not readable without sudo |
| Access log tail | **NOT VERIFIED** — no world-readable dedicated API access log found |

**Operator assistance:** On vm100 using an OS account that can run `sudo nginx -t` and read `/var/log/nginx/error.log` (and API access log if configured).

---

## 6. Health-watch cron

| Item | Evidence |
|------|----------|
| Crontab | `*/5 * * * * ~/bin/prod-api-health-watch.sh >> ~/logs/api-health-watch.log 2>&1` |
| Log file | `~/logs/api-health-watch.log` |
| Lines / outcomes | **9** lines, **9** × `health_ok`, **0** × `health_fail` |
| Approx. cron age | ~45 minutes at audit (consistent with post–image-deploy window) |

**Classification:** **STABLE** since install; **WARNING** for maturity — insufficient history for multi-day SLO proof.

---

## 7. Observation window (24–48h)

| Question | Assessment |
|----------|------------|
| Time since Phase B traffic on Docker | **~1–2 hours** at audit |
| Time since latest container start (`00352a9`) | **~44 minutes** at audit |
| Health cron continuous green | **~45 minutes** only |
| **Supports “stable 48h after cutover”?** | **No** — **WARNING** |

Recommend **owner hold** on cutover sign-off until **2026-12-14 ~06:00 UTC** (48h after Phase B proxy) **and** no restarts/failures, unless intervening deploy resets the clock.

---

## 8. Findings register

| ID | Finding | Class |
|----|---------|--------|
| F-01 | Prod + staging `/api/health` **200** / `ok:true` / postgres storage | **STABLE** |
| F-02 | Docker `healthy`, zero restarts since last start | **STABLE** |
| F-03 | Nginx routes `/api/` to **18080** (config read) | **STABLE** |
| F-04 | Health cron **all ok** in available log | **STABLE** |
| F-05 | Container resource use low | **STABLE** |
| F-06 | Staging delivery `demo-*` responds **200** (sample) | **STABLE** |
| F-07 | **48h** post-cutover stability **not** yet demonstrated | **WARNING** |
| F-08 | Container recreated for `00352a9` shortly before audit | **WARNING** |
| F-09 | Nginx test + error/access logs need **sudo** on vm100 | **NOT VERIFIED** |
| F-10 | Coolify staging container internals | **NOT VERIFIED** |
| F-11 | External alerting / Uptime Kuma history | **NOT VERIFIED** (Day 3 scope) |

**INCIDENT:** None detected; **no remediation attempted** per Day 2 charter.

---

## 9. Recommended actions (not executed)

| Priority | Action | Owner / when |
|----------|--------|----------------|
| P1 | Re-run this checklist after **48h** from Phase B proxy (~2026-12-14 UTC) | Day 2 follow-up or owner |
| P1 | Operator: provide nginx `error.log` snippet (no secrets) after sudo review | Khairul / ops |
| P2 | Day 3: wire **G-ALERT** (Uptime Kuma / n8n) on `prod-api-health-watch.sh` exit ≠ 0 | Authorized Day 3 |
| P2 | Export `VIVIDWORKS_LARAVEL_IMAGE` in compose env on vm100 for operational `docker compose` commands | Maintenance window |
| P3 | Optional: read-only Coolify staging container health for parity with prod | Day 2+ ops |

---

## 10. Confirmation

- **No deployment**, restart, config edit, DB write, DNS/Cloudflare change, or publish/unpublish test was performed during this audit.
- Evidence gathered via: HTTPS curls, SSH read-only to vm100 (Cloud Agent environment SSH secret), and repository ops docs.

---

## References

- `docs/operations/GOSME-POST-PR83-DEPLOY-2026-12-12.md`
- `docs/infrastructure/scripts/prod-api-health-watch.sh`
- `docs/governance/GOSME-OWNER-DECISIONS-2026-12-12.md`