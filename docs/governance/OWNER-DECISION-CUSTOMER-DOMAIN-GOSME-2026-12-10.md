# Owner decision — customer website domain (`gosme.my`)

**Date:** 10 December 2026 (Asia/Kuala_Lumpur)  
**Owner:** Khairul  
**Status:** **RECORDED** (documentation only — no implementation)  
**Repository:** `khairul-haizam/vividworks-site`  
**Related roadmap IDs:** **OD-6** (partial), **OD-7** (partial), **HOST-SUBDOMAIN-1**, **PREVIEW-URL-1**, **PUB-IMMUTABLE-1**, **PUB-ROLLBACK-1**

---

## 1. Summary

| Topic | Status |
|-------|--------|
| **Parent domain** | **OWNER DECIDED** — `gosme.my` |
| **Customer public hostname pattern** | **OWNER DECIDED** — `{slug}.gosme.my` (platform-managed, unique, permanent after publication) |
| **Customer hosting infrastructure** (CDN, origin, storage binding) | **OPEN** — not decided in this record |
| **Wildcard DNS** (`*.gosme.my`) | **LIVE** — Cloudflare proxied; Worker route `*.gosme.my/*` (evidence: `GOSME-POST-PR83-DEPLOY-2026-12-12.md` §3) |
| **Wildcard TLS** for `*.gosme.my` | **LIVE** — Universal SSL on zone `gosme.my` (operational; not a separate ACM product) |
| **Staging customer browse** | **APPROVED** — **`demo-{slug}.gosme.my`** only; see **GOSME-STAGING-BROWSE** in [`GOSME-OWNER-DECISIONS-2026-12-12.md`](./GOSME-OWNER-DECISIONS-2026-12-12.md) |
| **`*.staging.gosme.my`** | **REJECTED** — do not restore (interim removed 2026-12-12) |
| **Bring-your-own-domain** (custom apex / third-party DNS) | **OUT OF SCOPE** for this decision — remains **OD-7** deferred (Section H) unless pilot requires otherwise |

---

## 2. Confirmed customer workflow

1. Customer registers and creates a project (VividWorks SaaS application — separate hostname from customer sites; see §4).
2. Customer generates a website (AI and/or editor).
3. Customer **previews** the rendered site **before** publication (no separate customer-facing temporary domain required).
4. Customer approves and selects **Publish**.
5. The published site is served at the customer’s **permanent** platform URL: **`{allocated-slug}.gosme.my`** (examples: `kedaiabc.gosme.my`, `restoranmaju.gosme.my`, `khairulfresh.gosme.my`).

Preview and published public access are **different concerns**: preview uses an **authenticated in-platform** mechanism (or other architecture evaluated under **PREVIEW-URL-1**); publish activates the **public** `*.gosme.my` mapping.

---

## 3. Intended architecture (design targets — not implemented)

### 3.1 DNS

- **Wildcard DNS** concept: `*.gosme.my` points to the agreed customer-site edge or origin (provider and IPs **OPEN** until **OD-6** hosting stack is decided).
- **Apex** `gosme.my` is not assumed to be every customer site; apex may remain marketing, redirect, or separate product surface — **OPEN** unless owner specifies later.

### 3.2 TLS

- **Wildcard certificate** concept for `*.gosme.my` (issuance, renewal, and provider **NOT STARTED**).
- Per-host certificates are an alternative only if owner later rejects wildcard — not decided here.

### 3.3 Hostname → tenant / project resolution

At request time on `{slug}.gosme.my`:

1. Parse **slug** (leftmost DNS label).
2. Resolve **slug → project / tenant** via platform registry (allocation table or equivalent — **design only**).
3. Load **active published release** for that project (immutable release id from **PUB-IMMUTABLE-1**).
4. Serve static artefacts for that release (HTML/CSS/assets).

Resolution must fail closed (404/403) for unknown slug or unpublished projects.

### 3.4 Subdomain allocation and reservation

- **Unique slug** per customer project (or per site — product rule **OPEN** if one tenant may own multiple slugs).
- **Reservation** at project creation or first publish — exact UX gate **OPEN**; must prevent collisions and squatting on high-value labels.
- Slug is **permanent** for the customer’s public address after first successful publish unless owner approves a separate rename/migration policy (**not** defined here).

### 3.5 Publish activation and release mapping

- **Publish** binds an **immutable release id** to the project’s **active** public release pointer (**PUB-IMMUTABLE-1** unchanged).
- **Republish** creates a **new** release id; prior releases remain stored for **PUB-ROLLBACK-1**.
- Public URL hostname stays **`{slug}.gosme.my`**; content may change when active release pointer moves forward or rollback selects a prior release.

### 3.6 Preview (non-public)

- Preview reads renderer output (private storage / authenticated API) — **no** requirement for `{slug}-preview.gosme.my` or other customer-visible temp domain.
- **PREVIEW-URL-1** defines access control (owner/project member **200**, others **403**) and hash match to renderer output.

---

## 4. Separation from VividWorks SaaS application domain

Customer **published websites** use **`*.gosme.my`**.

The VividWorks **SaaS application** (registration, login, dashboard, editor shell, API clients) continues to use **separate** hostnames already in operations records, for example:

| Role | Example hostnames (existing ops — not replaced by this decision) |
|------|-------------------------------------------------------------------|
| Marketing | `https://vividworks.my` |
| Production API | `https://api.vividworks.my` |
| Staging API | `https://api-staging.vividworks.my` |
| SaaS SPA / app shell | **OD-2 OPEN** — may be `app.vividworks.my`, subdomain of `vividworks.my`, or other; **must not** be assumed identical to `{slug}.gosme.my` |

**OD-2** (SPA hosting domain, Sanctum/cookies, CORS) remains independent of customer site hostnames.

---

## 5. Immutable release and rollback (unchanged requirements)

This decision **does not** relax:

- **PUB-IMMUTABLE-1** — immutable release identifiers; public URL serves active published artefact; republish retains history.
- **PUB-ROLLBACK-1** — rollback restores prior release; owner-approved RTO; public `{slug}.gosme.my` must reflect rolled-back content within RTO during acceptance exercise.

Hosting implementation must map **active release** → filesystem/object storage path without mutating prior release blobs.

---

## 6. Owner decision register (OD cross-reference)

| ID | Topic | Status after this record |
|----|--------|---------------------------|
| **OD-6** | Customer hosting | **PARTIAL** — **URL pattern decided** (`*.gosme.my`); **where/how** static sites are hosted (stack, region, provider) **OPEN** |
| **OD-7** | Custom domains / SSL timing | **PARTIAL** — **Platform `*.gosme.my` edge LIVE** (Worker + CF SSL); **third-party BYO domains** remain deferred per roadmap Section H unless pilot requires |
| **OD-8** | GrapesJS before first publish | **APPROVED — N** (12 Dec 2026); spike only — see `GOSME-OWNER-DECISIONS-2026-12-12.md` |
| **OD-2** | SaaS SPA domain | **UNCHANGED — OPEN** |

---

## 7. Governance and PMR

- [PMR v1.12](./VIVIDWORKS-PROJECT-MASTER-RECORD-v1.12-2026-12-09.md) remains **ACCEPTED** for **production W1/Sanctum/deploy** posture; it is **not** amended by this file (no PMR version bump in this task).
- Planning alignment: [Project completion roadmap](../roadmap/VIVIDWORKS-PROJECT-COMPLETION-ROADMAP-2026-12-09.md) §F / §G / Phase 6.

---

## 8. Explicit non-actions (this task)

No application code, DNS, TLS, infrastructure, database, deployment, or publish was performed when recording this decision.