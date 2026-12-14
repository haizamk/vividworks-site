# OD-2 (GOSME) — SaaS web host decision

**Date (UTC):** 2026-12-14  
**Owner:** Khairul — aligned with ChatGPT planning session (recorded in agent chat)  
**Status:** **APPROVED** for **GOSME** product scope

---

## Decision

| Role | Hostname |
|------|----------|
| **GOSME SaaS** (primary product app / marketing shell for the website builder) | **`https://gosme.my`** |
| **Parent company** (VividWorks corporate, may host future **other** SaaS products) | **`https://vividworks.my`** |
| **Production API** | **`https://api.vividworks.my`** (unchanged) |
| **Staging API** | **`https://api-staging.vividworks.my`** |
| **Customer published sites** | **`https://{slug}.gosme.my/`** (unchanged — `OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md`) |
| **Staging customer browse** | **`https://demo-{slug}.gosme.my/`** |

**Intent:** **gosme.my** is the main customer-facing SaaS property for this project; **vividworks.my** is the technology/parent brand, not the GOSME app shell long term.

---

## Implementation follow-ups (not done by this doc)

| Item | Action |
|------|--------|
| Laravel `FRONTEND_URL` / CORS | **`https://gosme.my`** in production CORS (`cors.php`) — **DONE** 2026-12-14; `FRONTEND_URL` on vm100 may still be vividworks.my for e-mail links |
| Marketing / build env | **`VITE_SAAS_APP_BASE_URL=https://gosme.my`** on **vividworks.my** prod build — see `GOSME-MKT-CTA-BRIDGE-GOSME-2026-12-14.md`; **gosme.my** image ops still required |
| Sanctum / cookies | When SPA lives on gosme.my calling api.vividworks.my — cookie/Sanctum policy per OD-2 engineering note |

Roadmap **OD-2** row: **PARTIAL — GOSME hostname decided**; cookie/CORS engineering **OPEN**.

---

## Cross-references

- `GOSME-LAUNCH-SCOPE-OD-1-OD-11-2026-12-14.md`
- `GOSME-BRAND-DOMAIN-ARCH` in `GOSME-OWNER-DECISIONS-2026-12-12.md`