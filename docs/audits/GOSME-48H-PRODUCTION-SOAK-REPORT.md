# GOSME — 48-hour production soak monitoring report

**Report type:** Read-only observation (no production mutations)  
**Last updated (UTC):** 2026-12-14T06:14:40Z  
**Prepared by:** Cursor Cloud Agent  
**Related commits (context only):** B3 audit `91d35ad`; brand/domain `4a61860`  
**Not committed:** per owner instruction — review before commit  

**Owner (2026-12-12):** Interim snapshot **accepted**; soak **continues** unchanged; **do not commit** this file until owner approves; final script **on or after** `2026-12-14T05:15:39Z`.

**Final verification (2026-12-14):** Deadline passed; `prod-gosme-48h-soak-check.sh` executed read-only — see §13. **Do not commit** until owner approves updated verdict.

### Evidence classification (used throughout)

| Label | Meaning |
|-------|---------|
| **VERIFIED** | Check performed; result recorded |
| **NOT VERIFIED** | Check not performed or access denied — **not** a clean bill of health |
| **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** | Sample inspected; no failure in that sample only |

---

## Monitoring timeline

| Snapshot | UTC window | Artifact |
|----------|------------|----------|
| **1 — initial** | 2026-12-12T13:21:07Z – 13:21:18Z | `/opt/cursor/artifacts/soak-vm100-snapshot.log` |
| **2 — continuation** | 2026-12-12T13:22:58Z – 13:23:01Z | `/opt/cursor/artifacts/soak-vm100-continuation.log` |
| **3 — final** | 2026-12-14T06:14:37Z – 06:14:40Z | `/opt/cursor/artifacts/final-48h-soak-check.log`, `/opt/cursor/artifacts/final-soak-evidence-review.log` |
| **Final script run** | **2026-12-14T06:14:37Z** | **Executed** (deadline passed; exit **0**, `soak_verdict=PASS`) |

---

## 1. Cutover and soak deadline

| Milestone | Timestamp (UTC) |
|-----------|-----------------|
| **Phase B cutover** | **2026-12-12T05:15:39Z** (nginx backup suffix per ops log) |
| **48-hour completion** | **2026-12-14T05:15:39Z** |
| **Elapsed at interim snapshots** | **~8 h 7 m** (~17% of 48 h window) |
| **Elapsed at final verification** | **48 h 58 m** (`window_48h_met=yes`) |
| **Deadline passed?** | **yes** (confirmed **2026-12-14T06:14:37Z** ≥ **2026-12-14T05:15:39Z**) |

**Owner rule:** Formal **PASS** recorded only after deadline **and** successful final script — see §9 & §13.

---

## 2. Monitoring period and evidence

| Evidence source | Timestamp / artifact |
|-----------------|----------------------|
| Public HTTPS curls | Snapshots 1 & 2 — both **200** / `ok:true` |
| vm100 SSH | Snapshots 1 & 2 — see monitoring timeline |
| Prior soak note | `docs/operations/GOSME-48H-SOAK-STATUS-2026-12-12.md` (2026-12-12T08:26:10Z) |
| n8n / Uptime Kuma execution history | **NOT VERIFIED** (no n8n API poll; final turn) |
| API health **history** (full 48h) | **NOT VERIFIED** — cron log still **24** lines only (see §6) |
| Final soak script | **VERIFIED** executed **2026-12-14T06:14:37Z** — artifact `final-48h-soak-check.log` |

**`prod-gosme-48h-soak-check.sh`:** **Executed** after deadline; re-inspected before run — read-only; see §10 & §13.

---

## 3. API health results

| Endpoint | HTTP | Body (summary) |
|----------|------|----------------|
| `https://api.vividworks.my/api/health` | **200** | `"ok":true`, `"storage":"postgres"` |
| `https://api-staging.vividworks.my/api/health` | **200** | `"ok":true`, `"storage":"postgres"` |
| vm100 `http://127.0.0.1:18080/api/health` | **200** | (via SSH curl) |

**Snapshot 2 (13:22:58Z):** Prod + staging **200**, `ok:true`, `storage:postgres` — **VERIFIED**.

**Final (06:14:37Z):** Script `public_health=ok`; `validate-gosme-deploy-readiness.sh` — **all checks passed** (prod + staging public health curls; vm100 host_checks `ok=6` `fail=0` in captured stdout). Supplementary **06:14:40Z:** edge demo **200**.

**Regression observed:** **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** at executed check times (not a substitute for full 48 h telemetry).

---

## 4. Docker container status and uptime

| Field | Value |
|-------|--------|
| Container name | `vividworks-laravel-production` |
| Image tag (short) | `00352a94cfb356c2ad000d49ec237d5c1fd04193` |
| Status | **Up ~7 hours (healthy)** at snapshots 1 & 2 |
| Started (UTC) | **2026-12-12T06:09:53Z** — **VERIFIED** both snapshots |
| Health status | **healthy** — **VERIFIED** |
| Restart count | **0** — **VERIFIED** (snapshots 1 → 2; **final 06:14:40Z** unchanged) |

Container start is **after** cutover (05:15Z). **Final:** `health=healthy`, `status=running`, `restarts=0` — **VERIFIED**. **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** for restart loops across interim + final samples.

---

## 5. Nginx and Laravel error findings

### Nginx

| Check | Result |
|-------|--------|
| `location ^~ /api/` → `proxy_pass http://127.0.0.1:18080` | **VERIFIED** (readable `sites-available/vividworks-api` without sudo) |
| `location = /api/health` | Present in config snippet |
| Pre-proxy / pre-docker backups | **VERIFIED** present (prior `validate-gosme-deploy-readiness` pattern; not re-listed this turn) |
| `/var/log/nginx/error.log` recent lines | **NOT VERIFIED** — `sudo -n` not available to agent on vm100 |

### Laravel (container logs)

| Check | Result |
|-------|--------|
| Snapshot 1 — last 200 lines (publish/error filter) | **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** |
| Snapshot 2 — last 300 lines (publish/error filter) | **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** |
| Final — last 500 lines (publish/error filter) | **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** (`laravel_publish_error_sample=none_in_500_tail`) |
| Full container log since cutover | **NOT VERIFIED** |

**Publish-path errors:** **NOT VERIFIED** for complete history; sampled tails show no matching lines.

---

## 6. Existing external alerting status

| Mechanism | Status (evidence) |
|-----------|-------------------|
| vm100 cron `prod-api-health-watch-with-alert.sh` every 5 min | **VERIFIED** (crontab) |
| Wrapper + `gosme-health-alert.env` + base health script | **VERIFIED** (paths on vm100) |
| `~/logs/api-health-watch.log` | **VERIFIED** sample: **24** lines, **24** `health_ok`, **0** `health_fail` (interim + **final** unchanged; first/last line both `health_ok`) |
| n8n API Health Monitor (`hVb9F1OnXtmcyU57`) | Documented **LIVE** in runbooks — **NOT VERIFIED** this turn |
| Ops webhook POST | Documented + prior owner test — **NOT re-tested** this turn |
| Gmail/Telegram notify | **DRAFT** (`SbKCCgc6OpKVaoo8`) |
| Uptime Kuma preview | Installed — UI monitors **NOT VERIFIED** |

**Note:** Health log line count (**24**) is lower than the ~8 h × 12 runs/h expectation; likely log rotation or cron/webhook path change mid-soak (webhook install ~follow-up 2026-12-12). **No failures** in available log lines.

---

## 7. Edge delivery observations (read-only)

| URL | HTTP | Interpretation |
|-----|------|----------------|
| `https://demo-spae2e-demo.gosme.my/` | **200** (snapshots 1, 2, **final**) | Staging-prefix edge — **VERIFIED** at check times |
| `https://gosme-pilot-followup-dec12.gosme.my/` | **404** | Expected — technical pilot unpublish after follow-up E2E |

Cloudflare Worker config / KV/R2 bindings: **NOT VERIFIED** (no CF API; no binding changes attempted).

---

## 8. Incidents, anomalies, unavailable evidence

| Item | Classification |
|------|----------------|
| API / container health during snapshot | **No incident** |
| Container restarts | **0** |
| Health cron failures in log sample | **0** |
| nginx error log without sudo | **NOT VERIFIED** |
| Full 48 h health-cron **log** history | **NOT VERIFIED** — file still **24** lines at final (expects ≫24 for 48 h @ 5 min) |
| n8n execution history for soak period | **NOT VERIFIED** |
| Uptime Kuma history | **NOT ACCESSIBLE** (no UI/API poll) |
| Customer-reported publish failures | **None captured** in this task |

---

## 9. Verdict (interim + final gate)

| Phase | Verdict | Basis |
|-------|---------|--------|
| **Interim monitoring** (snapshots 1–2) | **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** | Point-in-time health, container stable, cron log sample clean |
| **Formal soak PASS** (pre-deadline) | **INSUFFICIENT EVIDENCE** | Window not complete; script not run (historical) |
| **Formal soak PASS** (post-deadline) | **PASS** | `window_48h_met=yes`, script exit **0**, `soak_verdict=PASS`, `deploy_readiness=ok`, `public_health=ok`; container **0** restarts at final sample |
| **Observability completeness** | **INSUFFICIENT EVIDENCE** (non-blocking for script gate) | nginx error log, n8n/Kuma histories, full cron log span — see §13 missing evidence |
| **FAIL** | **Not declared** | No executed check reported API/container failure at final time |

**Rationale (final):** The repo’s read-only gate script completed after the deadline with `soak_verdict=PASS`. That does **not** prove uninterrupted cron logging or alerting for every minute of the window; gaps are listed explicitly and were **not** treated as passes.

**B4 update in `GOSME-5DAY-PRODUCTION-READINESS-REPORT`:** **Pending owner approval** of this report — agent did **not** edit that file (no commit authorized).

---

## 10. Final soak script — read-only analysis

**Script:** `docs/infrastructure/scripts/prod-gosme-48h-soak-check.sh`  

**Invokes:** `validate-gosme-deploy-readiness.sh` (SSH read-only host checks + public health curls).

| Action | Mutates production? |
|--------|---------------------|
| Time/elapsed calculation | No |
| `validate-gosme-deploy-readiness.sh` | **No** — `docker ps`, `curl` health, file existence, nginx grep |
| SSH `grep -c health_ok` on log | **No** |
| Public health curls + JSON assert | **No** |
| Publish / unpublish / migrate / deploy | **None** |

**Conclusion:** Script is **strictly read-only**. **Authorized to run only after `2026-12-14T05:15:39Z`** when `window_48h_met=yes`; until then exit is `soak_verdict=PENDING` even if health checks pass.

**Script re-inspected 2026-12-12T13:23Z:** unchanged from audit; dependencies still read-only.

---

## 13. Final verification execution record

| Field | Value |
|-------|--------|
| Deadline (UTC) | **2026-12-14T05:15:39Z** (MYT **2026-12-14 13:15:39**) |
| Current UTC at Step 2 | **2026-12-14T06:14:31Z** — deadline **passed** |
| Script safety (Step 1) | **Confirmed read-only** — `prod-gosme-48h-soak-check.sh` + `validate-gosme-deploy-readiness.sh` (no deploy/restart/migrate/publish) |
| Final execution timestamp (UTC) | **2026-12-14T06:14:37Z** |
| Command | `./docs/infrastructure/scripts/prod-gosme-48h-soak-check.sh` |
| Exit code | **0** |
| Script `soak_verdict` | **PASS** |
| Artifact (full stdout) | `/opt/cursor/artifacts/final-48h-soak-check.log` |
| Supplementary evidence | `/opt/cursor/artifacts/final-soak-evidence-review.log` |

### Checks performed (final script + supplementary)

| # | Check | Result |
|---|--------|--------|
| 1 | Soak window ≥ 48 h from cutover | **VERIFIED** — `elapsed_hours=48`, `window_48h_met=yes` |
| 2 | vm100 compose dir / compose.yml / .env | **VERIFIED** — OK in stdout |
| 3 | Production Docker container present | **VERIFIED** — `host_checks fail=0` (validate path; docker line not duplicated in tee buffer) |
| 4 | Local prod API `127.0.0.1:18080/api/health` | **VERIFIED** — validate passed; supplementary container `health=healthy` |
| 5 | nginx rollback backups + proxy snippet | **VERIFIED** — OK in stdout |
| 6 | Public prod API health | **VERIFIED** — `public_health=ok` |
| 7 | Public staging API health | **VERIFIED** — `[validate-gosme-deploy] all checks passed` |
| 8 | vm100 `api-health-watch.log` `health_ok` count | **VERIFIED** — `vm100_health_ok_log_lines=24`, **0** fail in file |
| 9 | Container restart count | **VERIFIED** — `restarts=0` |
| 10 | Staging edge demo fixture | **VERIFIED** — `edge_demo_spae2e=200` |
| 11 | Laravel publish/error tail sample | **VERIFIED** — no matches in last 500 lines |
| 12 | nginx `/var/log/nginx/error.log` | **NOT ACCESSIBLE** — `sudo -n` denied |
| 13 | n8n alert workflow executions | **NOT VERIFIED** |
| 14 | Uptime Kuma history | **NOT ACCESSIBLE** |
| 15 | Full 48 h cron log continuity | **NOT VERIFIED** — log size **24** lines at final |

### Complete script output (2026-12-14T06:14:37Z)

```
soak_cutover_utc=2026-12-12T05:15:39Z
soak_check_utc=2026-12-14T06:14:37Z
elapsed_hours=48
elapsed_minutes_remainder=58
window_48h_met=yes
OK  test -d /home/<redacted>/vividworks-api-docker
OK  test -f /home/<redacted>/vividworks-api-docker/docker-compose.yml
OK  test -f /home/<redacted>/vividworks-api-docker/.env
OK  nginx pre-proxy backup present
OK  nginx pre-docker backup present
OK  true
host_checks ok=6 fail=0
[validate-gosme-deploy] public health
[validate-gosme-deploy] all checks passed
deploy_readiness=ok
vm100_health_ok_log_lines=24
public_health=ok
soak_verdict=PASS
exit_code=0
```

*(Locale warnings on remote bash omitted; paths redacted in report — full log on disk uses `[REDACTED]` for home username.)*

### Evidence summary

- **Production API:** **VERIFIED** healthy at final execution via script + prior snapshots.
- **Staging API:** **VERIFIED** healthy at final execution.
- **Docker:** **VERIFIED** running, healthy, **0** restarts since **2026-12-12T06:09:53Z**.
- **Health-watch log:** **VERIFIED** no `health_fail` in available **24** lines; **NOT VERIFIED** that log covers entire 48 h window.
- **Edge demo:** **VERIFIED** HTTP 200.

### Missing / inconclusive evidence

- nginx error log (permissions)
- n8n execution history for soak window
- Uptime Kuma UI/history
- Continuous cron/metrics trail for full 48 h (log line count anomaly)

### Final verdict (owner gate)

| Verdict | **PASS** |
|---------|----------|
| **Rationale** | Post-deadline read-only script completed with exit **0** and `soak_verdict=PASS`; all **executed** production/staging/container/edge checks succeeded. Observability gaps above were **not** inferred as success. |

**Post-commit actions (owner):** Approve report commit; optionally update **B4** in 5-day readiness doc; investigate health-log line count vs cron cadence; optional sudo nginx review; **B3 G-ALERT implementation remains unauthorized** until separate approval after soak sign-off.

---

## 11. Outstanding risks and recommended next actions

| # | Action | When |
|---|--------|------|
| 1 | ~~Continue passive soak~~ | **Done** — deadline passed |
| 2 | ~~Run `prod-gosme-48h-soak-check.sh`~~ | **Done** — **2026-12-14T06:14:37Z**, **PASS** |
| 3 | If owner accepts §13 verdict, update `GOSME-5DAY-PRODUCTION-READINESS-REPORT` **B4** | **After owner approves** report commit |
| 4 | Optional: owner reviews nginx error log with sudo on vm100 | Anytime |
| 5 | **B3** synthetic publish E2E (Option 1, daily cron, webhook-only) | **Only after** soak **PASS** + **separate** owner authorization — **not** started |

---

## 12. Compliance confirmation

| Constraint | Met |
|------------|-----|
| No deploy/restart/migrate | **Yes** |
| No publish/unpublish tests | **Yes** |
| No cron/B3/n8n/Laravel/CF/DNS changes | **Yes** |
| No git commit/push of this report | **Yes** (file local only) |

---

*B3 (Option 1, daily vm100 cron, webhook-only) — recorded preference only; **unauthorized** until soak PASS + explicit implementation approval.*

*Soak monitoring continuation complete for this turn — awaiting owner review; **not committed**.*