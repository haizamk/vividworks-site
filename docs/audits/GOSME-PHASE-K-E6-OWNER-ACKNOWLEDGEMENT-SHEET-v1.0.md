# GOSME ACC — Phase K E6 Owner Acknowledgement Sheet (A1–A8)

| Field | Value |
|-------|--------|
| **Version** | 1.2 |
| **Date** | 17 December 2026 (RR provenance cross-doc alignment) |
| **Owner** | Khairul |
| **Purpose** | Consolidated sign-off for **E6** operator / Termius / manual-tool workflows |
| **Authority** | `GOSME-PHASE-K-TERMIUS-OPERATOR-WORKFLOW-VERIFICATION-v1.0.md` (E6) §4–§5 |
| **Related** | Master **v2.7** §4–§5; RR worksheet **v2.5**; sign-off pack **v1.3**; K-Gate report **v1.7** |

**Rules**

- Complete **one row per A-item**. Do **not** provide secret values, bearer tokens, or passwords.
- Use **ACTIVE** / **INACTIVE** / **UNKNOWN** for L1/L2 use per tool or host (as applicable).
- **Technical verification** covers repo, Cursor SSH/terminals, n8n API inventory, and partial GitHub secret names (see E6 v1.3 / E5 §15). **Private devices** rely on owner rows below.
- **Operational model:** Cursor runs ordinary commands on its own; when **sudo** is required on a host, the **owner** may need to execute the command — **not** every server-side inspection is owner-operated.
- Signing this sheet does **not** authorize migration, token retirement, or Phase K implementation.

---

## Technical baseline (verified — not owner sign-off)

| Topic | Status |
|-------|--------|
| In-repo Termius R10 | **DOCUMENTATION ONLY** — no L1/L2 blocks |
| Cursor live HTTP with legacy `ADMIN_TOKEN` | **NOT FOUND** in inspected Cursor history |
| Cursor unauthenticated L1/L2 `curl` (audits) | **CONFIRMED** — Cursor audit traffic (see **OQ-E6-3**); not operator legacy bearer use |
| PHPUnit L1/L2 | **CONFIRMED** — in-process tests only (R-02/R-03) |
| Staging Coolify `ADMIN_TOKEN` **key** on disk / in container | **PARTIALLY VERIFIED** (key nonempty on staging — **who configured: UNKNOWN**, **OQ-E6-4**) |
| Termius mobile `ADMIN_TOKEN` env | **UNKNOWN** — owner **A2** |
| Server deploy-user shell history (preview + vm100) | **NOT FOUND** for L1/L2 strings — **does not** prove never run |
| n8n `n8n.vividai.my` workflow inventory | **VERIFIED** (read-only API, 2026-12-17) — **no** L1/L2 paths in any workflow graph (E5 §15) |

---

## A1–A8 acknowledgement table

| ID | Question | L1 status (owner) | L2 status (owner) | Evidence / notes (no secrets) | Date | Signature |
|----|----------|-------------------|-------------------|-------------------------------|------|-----------|
| **A1** | **Termius saved hosts** — labels and whether any snippet calls L1/L2 | **INACTIVE** | **INACTIVE** | Owner: **Termius mobile** SSH to **Preview VPS** and **Production VM100**. **No** saved L1/L2 snippets. **Cursor** also has SSH to both (technical ops; not Termius). Host labels: preview VPS, vm100 (operator naming). | 2026-12-17 | _(pending formal sign)_ |
| **A2** | **Termius snippets / synced env** — any `ADMIN_TOKEN` or bearer curl for inquiries/catalog? | **UNKNOWN** | **UNKNOWN** | Owner: **unsure** whether `ADMIN_TOKEN` was ever set in Termius environment variables. **No** L1/L2 snippets per A1. Server-side `ADMIN_TOKEN` keys do **not** prove Termius env sync (**OQ-E6-4**). | 2026-12-17 | _(pending)_ |
| **A3** | **Laptop/desktop shell scripts** (personal, outside git) | **UNKNOWN** | **UNKNOWN** | Owner **believes no laptop/desktop is currently used**; personal scripts **UNKNOWN** — **not** marked definitively absent. | 2026-12-17 | _(pending)_ |
| **A4** | **Saved curl commands** (Termius, notes, shell history on **your** devices) | **INACTIVE** | **INACTIVE** | Owner: **no** saved curl commands. Aligns with A1 (no L1/L2 snippets). | 2026-12-17 | _(pending)_ |
| **A5** | **Local `.env`** — is `ADMIN_TOKEN` **key** set on any machine you use? | **no** | **no** | Owner: **no** personal `.env` files containing VividWorks `ADMIN_TOKEN`. (Distinct from staging/production **server** Coolify/vm100 files.) | 2026-12-17 | _(pending)_ |
| **A6** | **Postman / Insomnia / similar** — collections calling L1/L2? | **INACTIVE** | **INACTIVE** | Owner: **no** Postman/Insomnia usage for L1/L2. | 2026-12-17 | _(pending)_ |
| **A7** | **Manual staging L1/L2** — used in last **90** days? | **INACTIVE** | **INACTIVE** | Owner: **no** manual L1/L2 API calls in the last **90** days. Does not disprove Cursor audit probes (**OQ-E6-3**). | 2026-12-17 | _(pending)_ |
| **A8** | **M3 catalog PUT (L2)** on `api-staging.vividworks.my` | **INACTIVE** | **INACTIVE** | Owner: **no** manual L2 Grow Monthly catalog update. Repo M3 procedure remains **DOCUMENTATION ONLY** (R-08). | 2026-12-17 | _(pending)_ |

---

## Owner-only confirmation checklist (yes/no/unknown)

| # | Question | Response |
|---|----------|----------|
| **OQ-E6-1** | I use **Termius on mobile** as my primary SSH path to preview VPS and/or vm100. | **yes** |
| **OQ-E6-2** | Any **personal** curl/Postman still calls **L1** and/or **L2** with legacy bearer. | **no** |
| **OQ-E6-3** | Dec **2026** Traefik L1 lines on staging were **me**, **Cursor audits only**, or **unknown third party**. | **Cursor audits only** (owner attribution; does not identify every Cloudflare client IP) |
| **OQ-E6-4** | Staging Coolify `ADMIN_TOKEN` **key** on disk is intentional; I know who can edit that app env. | **Who set/configured staging `ADMIN_TOKEN` remains UNKNOWN.** Key presence on disk/container **verified** technically (E5 §14–§15); Coolify UI custody **not** fully verified here. |
| **OQ-E6-5** | n8n on `n8n.vividai.my` — sanitized inventory / management. | **Owner authorizes Cursor to manage all workflows** in the connected n8n instance. **Cursor completed read-only API inventory** 2026-12-17 (E5 §15); **no** workflow edits this task. |
| **OQ-E6-6** | **GitHub/org/environment secret names** include **no** `ADMIN_TOKEN` / legacy L1/L2 credentials (names only). | **UNKNOWN** for **organization** and **Origin canonical** repo stores. **Mirror repo** `haizamk/vividworks-site` names enumerated — see E5 §15 / E9 addendum. |

---

## Attestation block

I have reviewed E6 v1.3 technical findings and the owner-provided responses above. I understand **UNKNOWN** / **NOT VERIFIED** does not authorize legacy retirement.

| Name | Role | Date | Signature |
|------|------|------|-----------|
| Khairul | Owner | | _Pending formal signature_ |

**E6 workstream status after responses (2026-12-17):** **PARTIALLY VERIFIED — NOT COMPLETE** — owner **A1–A8** rows **recorded**; formal **signature** here **PENDING**. Residual risks **RR-01–RR-12** on worksheet **v2.5** / master **v2.7** §6: all **ACCEPT RISK** recorded (2026-12-17); all RR signatures **PENDING**. Sign-off pack **v1.3**. **A2/A3** **UNKNOWN** unchanged; **ACK-E1–E12** not inferred from this sheet.

---

## Change history

| Version | Date | Summary |
|---------|------|---------|
| **1.2** | 2026-12-17 | RR cross-refs (worksheet **v2.5**, master **v2.7**, pack **v1.3**; **RR-01–RR-12 ACCEPT**). §A–F technical baseline **unchanged**. |
| 1.1 | 2026-12-17 | Owner A1–A8 and OQ-E6 responses recorded |
| 1.0 | 2026-12-16 | Initial E6 acknowledgement sheet |