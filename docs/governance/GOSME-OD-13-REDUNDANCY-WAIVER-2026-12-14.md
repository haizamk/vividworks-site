# GOSME — **OD-13** waiver (Uptime Kuma redundancy)

**Date (UTC):** 2026-12-14  
**Owner:** Khairul Haizam  
**Context:** Roadmap allows **OPS-PILOT-1 partial** only with **OD-13** on file when alerting is not fully verified. LAUNCH-READY-1 closes with **OPS-PILOT-1 FULL** via n8n + vm100; this record documents **intentional deferral** of Uptime Kuma UI monitors.

---

## Decision

| Item | Decision |
|------|----------|
| **Primary G-ALERT path** | n8n health monitor + B3 publish synthetic + **Gmail notify** — **VERIFIED** (`GOSME-N8N-GMAIL-PUBLISH-2026-12-14.md`) |
| **Uptime Kuma** (`127.0.0.1:3001` on preview VPS) | **Installed**; **HTTP monitors in UI not required** for LAUNCH-READY-1 |
| **OD-13** | **APPROVED** — accept launch without Kuma monitor configuration; owner may add Kuma monitors later via `GOSME-UPTIME-KUMA-2026-12-12.md` |

**Rationale:** Redundant with n8n; Kuma requires owner browser login over SSH tunnel — not blocking controlled Mode B launch.

---

## Sign-off

| Role | Name | Date (UTC) |
|------|------|------------|
| Owner | Khairul Haizam | 2026-12-14 |