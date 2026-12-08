# I3 — API contract proposal (F1 invoke gate)

**Date:** 8 December 2026 (MYT)  
**Status:** **Implemented** on staging (`main` @ `0701c68+`). Production: gated — [I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md](./I3-PRODUCTION-GATE-CHECKLIST-2026-12-08.md).  
**Endpoint:** `POST /api/ai/design-generations` (unchanged path)

---

## 1. Middleware stack (proposed)

```text
auth:sanctum → verified → throttle:12,1 (tune with owner) → DesignGenerationController
```

**Unchanged:** `POST /api/ai/design-callback` (separate middleware chain).

---

## 2. Preconditions (client)

1. I1 register + **verified** email.  
2. I2 onboarding complete (tenant + free/active subscription).  
3. I2 `POST /api/projects` created row with `project_id` used in F1 payload.

---

## 3. Authorization (server)

After JSON validation, before `DesignGenerationService::generate()`:

1. `$user = $request->user()` (sanctum).  
2. `$tenant = PersonalTenantResolver::requireForUser($user)` — same as projects.  
3. Assert `Project::query()->where('tenant_id', $tenant->id)->where('project_id', $payload['project_id'])->exists()`.  
4. If false → **403** `project_forbidden` (or reuse Malay copy pattern).

**Do not** accept tenant id from headers or body.

---

## 4. HTTP outcomes

| Condition | HTTP | Body (proposed) |
|-----------|------|-----------------|
| Missing/invalid token | 401 | Sanctum default |
| Unverified email | 403 | Laravel `verified` message |
| Not onboarded | 403 | `Onboarding diperlukan…` (reuse I2 message) |
| `project_id` not in tenant | 403 | `project_id` tidak sah atau tiada akses. |
| Valid payload + owned project | 202/200/… | **Unchanged** F1 response shape from service |
| Validation errors | 422 | Unchanged `invalid_payload` |

---

## 5. Legacy / orphan `project_id`

| Traffic | Policy (proposed) |
|---------|-------------------|
| **New SaaS users** | Must use I2-created `project_id`; 403 otherwise. |
| **Existing 50 staging generations** | Read/callback paths unchanged; **no** new invoke required for historical rows. |
| **Internal / n8n test keys** | Use dedicated service account + project rows, or staging-only bypass env (owner decision) — **not** in minimum I3. |

---

## 6. Rate limiting

Keep global throttle; consider per-user throttle after auth (same `12/min` as I2 for consistency).

---

## 7. Approval checklist (Owner / Guru)

- [ ] Approve 403 copy (BM/EN).  
- [ ] Approve **no** legacy bypass on staging for anonymous invoke.  
- [ ] Confirm n8n W1 staging uses **owned** `project_id` for new tests.  
- [ ] Staging-only implementation before production F1 gate.