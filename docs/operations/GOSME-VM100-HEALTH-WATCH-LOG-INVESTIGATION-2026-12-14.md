# GOSME — vm100 health-watch log investigation (read-only)

**Investigation UTC:** 2026-12-14T06:50:27Z  
**Remediation UTC:** 2026-12-14T06:55:43Z (owner-authorized)  
**Cron verify UTC:** 2026-12-14T07:01:25Z — log mtime advanced at **:00** boundary; line count **28**  
**Owner:** Khairul  
**Context:** 48h soak **PASS** with observability caveat — `~/logs/api-health-watch.log` had only **24** lines vs ~576 expected at 5 min cadence over 48 h.  
**Mutations:** **None** on vm100 (read-only SSH + one manual health check stdout only).

**Artifact:** `/opt/cursor/artifacts/vm100-health-log-investigation.log`

---

## Summary

| Finding | Status |
|---------|--------|
| Soak script gate (API/container health at deadline) | Unchanged — **PASS** |
| `api-health-watch.log` as proof of 48 h cron success | **NOT VERIFIED** — file **stale** |
| 24-line log hypothesis | Cron file mtime frozen since **2026-12-12T08:05:02Z**; no logrotate rule (see §1–2) |
| nginx `error.log` content during soak | **NOT ACCESSIBLE** to agent (permissions) |

---

## 1. Health log facts (VERIFIED)

| Field | Value |
|-------|--------|
| Path | `~/logs/api-health-watch.log` |
| Lines | **24** (all `health_ok`) |
| Size | 240 bytes |
| **Last mtime** | **2026-12-12 16:05:02 +0800** (~**2026-12-12T08:05:02Z**) |
| Log directory created | **2026-12-12 14:10 +0800** (~install-day webhook/cron) |
| Alternate logs (`/var/log/vividworks-api-health.log`, rotated copies) | **None found** |
| logrotate rule for this file | **None** |

**Interpretation:** From cutover (**2026-12-12T05:15:39Z**) through final soak check (**2026-12-14T06:14:37Z**), this log does **not** document continuous cron success—only **~2 hours** of append activity on **2026-12-12** (24 × 5 min).

---

## 2. Cron configuration (VERIFIED)

```
*/5 * * * * $HOME/bin/prod-api-health-watch-with-alert.sh >>$HOME/logs/api-health-watch.log 2>&1
```

(Exact home path on host; see crontab on vm100.)

| Check | Result |
|-------|--------|
| `cron` daemon | **Running** (`/usr/sbin/cron`) |
| Wrapper + env file present | **Yes** |
| Manual run (interactive SSH) | **health_ok**, exit **0** |
| Manual run with `env -i` (no `HOME`) | **Fails** — tries `exec /bin/prod-api-health-watch.sh` (exit **127**) |
| Manual run with `HOME` set (cron-like) | **health_ok**, exit **0** |
| Cron syslog (`grep CRON`) | **NOT ACCESSIBLE** without elevated read on host syslog |
| User cron mail | **No** readable mail file observed |

**Hardening (repo only, not deployed):** `install-vm100-health-alert-webhook.sh` now writes the wrapper with **install-time absolute home paths** so an empty `HOME` under cron cannot break `exec`. **Re-run install on vm100 requires separate owner authorization** (updates crontab + `~/bin`).

---

## 3. Why soak PASS still stands

The formal gate uses **read-only** `prod-gosme-48h-soak-check.sh` (public health, validate deploy readiness, point-in-time log grep). That gate **passed** at deadline.

This investigation **does not** upgrade the stale log into full-window evidence. It **explains** the **INSUFFICIENT EVIDENCE** observability caveat in `docs/audits/GOSME-48H-PRODUCTION-SOAK-REPORT.md` §9/§13.

---

## 4. nginx error log

| Check | Result |
|-------|--------|
| Path | `/var/log/nginx/error.log` |
| Permissions | **nginx service account** — not world-readable (68355 bytes) |
| mtime (host local) | **2026-12-14 14:27** — file **is being written** |
| Agent read / `sudo -n tail` | **Denied** (password sudo) |
| Owner `sudo tail -50` (2026-12-14, vm100) | **VERIFIED** — screenshots in owner chat; summary below |

### Owner sample summary (last ~50 lines, **2026/12/14** host local)

All sampled lines are nginx **`[error]`** with message **`access forbidden by rule`** on **`api.vividworks.my`** — i.e. **deny rules blocked probes**, not upstream/API application faults.

| Window (local) | Client IP(s) | Pattern |
|----------------|--------------|---------|
| **13:56:37–13:56:56** | `185.242.3.9` | High-rate **`.env` path scan** (`/backend/.env`, `/laravel/.env`, `/public/.env`, `/docker/laravel/.env`, …) plus `/.aws/credentials`, `/.aws/config` |
| **14:27:31–14:27:38** | `143.244.55.153`, `.139`, `.198` | **OWA / Exchange-style** encoded probes under `/owa/…` (unrelated to Laravel stack) |
| **14:51:34** | `130.12.181.225` | `GET /.env` |

**Soak interpretation:** **NO FAILURE OBSERVED IN AVAILABLE EVIDENCE** for GOSME API proxy health, PHP/Laravel upstream errors, or cutover-related nginx faults in this tail. Noise is **expected internet scanning**; rules are doing their job. This does **not** replace full log review or WAF/alerting on sustained attacks (optional ops follow-up).

**Recorded:** 2026-12-14T07:04Z (UTC) from owner-provided terminal capture on vm100.

---

## 5. Recommended next actions (owner / authorized ops)

| Priority | Action | Authorization |
|----------|--------|---------------|
| P1 | `sudo grep prod-api-health-watch` in syslog | **Optional** — cron append **VERIFIED** post-remediation (§6) |
| P2 | Absolute-path wrapper + crontab | **Done** (§6) |
| P3 | Health log mtime every 5 min | **VERIFIED** at **2026-12-14T07:00:01Z** |
| P4 | nginx `sudo tail` | **Done** — §4 owner sample |
| P5 | B3 publish-path alerting | **Still separate** authorization |

---

## 6. Remediation (2026-12-14, owner-authorized)

| Action | Result |
|--------|--------|
| Rewrite `~/bin/prod-api-health-watch-with-alert.sh` with **absolute** home paths | **Done** |
| Crontab entry → absolute script + log paths (no `$HOME`) | **Done** |
| `env -i` minimal test (no `HOME`) | **health_ok**, exit **0** |
| Cron auto-append after fix | **VERIFIED** — mtime **2026-12-14T07:00:01Z** (~5 min after fix) |
| `install-vm100-health-alert-webhook.sh` (repo) | Crontab template updated; already had absolute wrapper |

**nginx `sudo tail`:** Owner sample recorded in **§4** (agent still cannot passwordless sudo).

**Artifact:** `/opt/cursor/artifacts/vm100-health-watch-remediation.log`

---

## 7. Compliance

| Rule | Met |
|------|-----|
| No deploy/restart/migrate/publish | **Yes** |
| vm100 cron + wrapper only (authorized) | **Yes** |
| No secrets printed | **Yes** |
