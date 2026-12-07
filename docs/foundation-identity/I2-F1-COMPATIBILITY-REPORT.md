# I2 — F1 compatibility report

**Date:** 7 December 2026 (MYT)  
**Scope:** Audit / spike — **no F1 or I3 code changes**

---

## 1. F1 contract summary (unchanged)

| Field | Rule | Source |
|-------|------|--------|
| `project_id` | Required text, max **64** | `DesignGenerationService::validate` |
| `request_id` | Required text, max **100** | Same |
| Uniqueness | `(project_id, request_id)` on `generations` | Migration |
| Webhook to n8n | Body includes `project_id`, `request_id`, `package`, `design_mode`, … | `webhookBody()` |
| Callback | Matches `project_id` / `request_id` to generation row | `DesignCallbackStore` |

---

## 2. Mapping I2 → F1 (D-PROJECT-COL)

| Concept | I2 `projects` column | F1 / n8n usage |
|---------|----------------------|----------------|
| Internal integration id | `projects.project_id` (text, unique) | **`POST /api/ai/design-generations`** payload `project_id`; stored in `generations.project_id`, `generation_contexts.project_id`, callback inbox |
| Customer-facing id | `projects.public_id` (uuid) | **Not** sent to n8n today; use in SaaS/marketing URLs only |
| Surrogate PK | `projects.id` (uuid) | Laravel relations only |

**Rule:** SaaS UI shows `public_id`; when calling F1, client uses **`project_id`** string from project create response.

---

## 3. Staging data reality

| Metric | Value |
|--------|--------|
| `generations` rows | 50 |
| Distinct `generations.project_id` | 50 |
| `projects` rows | 3 |
| Overlap | **Subset** — most F1 rows predate I2 and have no `projects` row |

**Compatibility:** I2 does **not** alter existing generation rows. No FK prevents F1 from using arbitrary `project_id` strings (staging tests use `project-001`, etc.).

**I3 implication (out of scope here):** Future gate may require `projects.project_id` to exist and belong to user’s tenant before invoke — **legacy 50 rows** remain readable; **new** customer invokes should use I2-created ids.

---

## 4. `ProjectIdGenerator` vs F1 validator

Staging format: `vw_{slug8}_{ulid}` (lowercase), length ≤ 64.

| Check | Result |
|-------|--------|
| Max length 64 | ✅ `Str::limit(..., 64)` |
| Characters | Alphanumeric + `_` — compatible with text column |
| Global unique | ✅ DB unique on `projects.project_id` |
| n8n / W1 | No schema change — opaque string |

---

## 5. Callback & job correlation

Callback pipeline keys on `project_id` + `request_id` + `job_id` — **independent** of `projects.public_id`.

**Risk:** If client sends wrong `project_id` (typo), generation still created under orphan id — I3 + ownership checks mitigate for new traffic.

---

## 6. SiteSpec persistence

- `generations.sitespec` jsonb updated on successful callback — unchanged by I2.
- No tenant column on `generations` — tenancy enforced at API layer (I3), not storage migration in I2.

---

## 7. n8n W1

- Published workflow expects `package` including `free` — aligns with D-PHASE-SUB.
- W1 does not need `public_id` — **do not** change webhook contract for I2.

---

## 8. Breaking-change assessment

| Change | Breaks F1? |
|--------|------------|
| Add I2 tables | **No** |
| Add I2 APIs | **No** |
| Create projects with new `project_id` format | **No** — F1 accepts any valid string |
| Add FK generations → projects | **Yes** — would break legacy rows — **reject** for I2 |
| Rename `generations.project_id` | **Yes** — **reject** |

---

## 9. Owner decisions

1. At I3, require `projects` row exists for invoke? (recommended for new traffic only)  
2. Allow manual/link legacy F1 ids to `projects` later? (optional I6 / backfill)  
3. Document SaaS client: always use `project_id` from `POST /api/projects` for F1 calls