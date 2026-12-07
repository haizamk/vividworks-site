# I2 — API contract proposal (staging baseline)

**Date:** 7 December 2026 (MYT)  
**Status:** PROPOSAL — aligned with **`vividworks-site` `main`** (`ff3bb4d`) and staging **`b8fefc2`** (8 Dec 2026 redeploy)  
**Auth:** Laravel Sanctum bearer token unless noted

---

## 1. Principles

- **D-ONBOARD-PHASE:** I1 register ≠ I2 onboarding (separate HTTP calls).
- **D-TENANT-RES:** Tenant resolved server-side via `PersonalTenantResolver` (membership query).
- **D-EMAIL-V:** Project create requires **`verified`** middleware on staging.
- **D-PHASE-SUB:** Onboarding creates `plan_code=free`, `status=active`.
- **Idempotency:** Repeat `POST /api/onboarding` returns **200** with same tenant (no duplicate tenant for same user).

---

## 2. Flow (target sequence)

```mermaid
sequenceDiagram
  participant C as Client
  participant API as Staging API
  C->>API: POST /api/register (I1)
  C->>API: GET /api/email/verify/... (I1)
  C->>API: POST /api/login (I1)
  C->>API: POST /api/onboarding (I2)
  API-->>C: tenant_id, slug, plan_code
  C->>API: POST /api/projects (I2, verified)
  API-->>C: project_id, public_id
  Note over C,API: F1 design-generations still public until I3
```

---

## 3. Endpoints

### 3.1 `POST /api/onboarding`

| | |
|---|---|
| **Auth** | `auth:sanctum` |
| **Verified** | **Required** on canonical repo (`verified` middleware); staging image may differ until redeploy |
| **Body** | Empty JSON object or no body |
| **Throttle** | `12/min` (staging) |

**201 Created** (first time):

```json
{
  "message": "Onboarding berjaya.",
  "tenant_id": "<uuid>",
  "slug": "<slug>",
  "plan_code": "free"
}
```

**200 OK** (already onboarded):

```json
{
  "message": "Onboarding sudah lengkap.",
  "tenant_id": "<uuid>",
  "slug": "<slug>"
}
```

**Side effects (single DB transaction):**

1. Create `tenants` (unique `slug` from user name + numeric suffix).
2. Create `tenant_memberships` (`role=owner`, `joined_at=now()`).
3. Create `subscriptions` (`plan_code=free`, `status=active`, `starts_at=now()`).

**403/401:** Missing or invalid token.

---

### 3.2 `POST /api/projects`

| | |
|---|---|
| **Auth** | `auth:sanctum` |
| **Middleware** | `verified` |
| **Body** | `{ "display_name": "string, required, max 255" }` |

**201 Created:**

```json
{
  "message": "Projek dicipta.",
  "project_id": "vw_<slug8>_<ulid>",
  "public_id": "<uuid>",
  "display_name": "..."
}
```

**403 — not onboarded:**

```json
{
  "message": "Onboarding diperlukan. Panggil POST /api/onboarding."
}
```

**403 — unverified email:** Laravel verified middleware (standard JSON).

**422:** Validation errors on `display_name`.

**Server rules:**

- `project_id` from `ProjectIdGenerator`: prefix `vw_`, tenant slug fragment (8), ULID, max **64** chars.
- `public_id` new UUID v4.
- `tenant_id` from resolver; **ignore** any client-supplied tenant id.

---

## 4. Internal services (staging)

| Class | Responsibility |
|-------|------------------|
| `PersonalTenantResolver` | `forUser()` / `requireForUser()` — first tenant with membership |
| `ProjectIdGenerator` | Deterministic string format for F1 |

---

## 5. Explicit non-goals (I2)

- No `X-Tenant-Id` header authority.
- No billing, invoices, or plan upgrades (I4).
- No automatic project creation on register or onboarding.
- No F1 middleware changes (I3).
- No public marketing CTA changes.

---

## 6. Proposed extensions (future, not staging today)

| Endpoint | Purpose |
|----------|---------|
| `GET /api/me` | User + tenant + subscription summary |
| `GET /api/projects` | List projects in resolved tenant |
| `GET /api/projects/{public_id}` | Detail by public id only |

---

## 7. Contract approval checklist (Guru / Owner)

- [ ] Approve Malay user-facing messages or standardize EN/BM?
- [ ] Require `verified` on onboarding?
- [ ] Confirm `project_id` generator format (`vw_{slug8}_{ulid}`) vs D-PID-FMT doc
- [ ] Confirm idempotent 200 vs 409 for duplicate onboarding