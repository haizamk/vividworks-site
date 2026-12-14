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

## 4. nginx error log (NOT ACCESSIBLE to agent)

| Check | Result |
|-------|--------|
| Path | `/var/log/nginx/error.log` |
| Permissions | **nginx service account** — not world-readable (68355 bytes) |
| mtime (host local) | **2026-12-14 14:27** — file **is being written** |
| Agent read / `sudo -n tail` | **Denied** |

### Owner one-liner (step 4)

On vm100, run once and paste summary into ops notes (or reply to agent):

```bash
sudo tail -50 /var/log/nginx/error.log
```

Look for sustained `error`/`crit` spikes after **2026-12-12T05:15:39Z**. Benign single lines during deploy are not necessarily soak failures.

**Do not** change nginx config or log permissions as part of this investigation unless separately authorized.

---

## 5. Recommended next actions (owner / authorized ops)

| Priority | Action | Authorization |
|----------|--------|---------------|
| P1 | On vm100: `sudo grep prod-api-health-watch /var/log/syslog` (or `journalctl`) — confirm whether cron still fires | Read-only |
| P2 | After P1: if cron fires but log mtime stale, **re-deploy wrapper** via updated `install-vm100-health-alert-webhook.sh` (absolute paths) or hand-edit `~/bin/prod-api-health-watch-with-alert.sh` | **Production mutation** — owner OK |
| P3 | Watch `stat ~/logs/api-health-watch.log` for **5–10 min** after fix — mtime should advance every 5 min | Read-only |
| P4 | nginx `sudo tail` per §4 | Owner on-box |
| P5 | B3 publish-path alerting | **Still separate** authorization |

---

## 6. Compliance

| Rule | Met |
|------|-----|
| No deploy/restart/migrate/publish | **Yes** |
| No cron/n8n/monitoring changes on vm100 | **Yes** |
| No secrets printed | **Yes** |