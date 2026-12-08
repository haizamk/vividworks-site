# I3 — n8n & callback boundary

**Date:** 8 December 2026 (MYT)

---

## Unchanged by I3 minimum

| Surface | Auth | Notes |
|---------|------|--------|
| `POST /api/ai/design-callback` | Shared secret / `AuthenticateDesignCallback` | n8n W1 → Laravel; validates generation exists |
| Webhook body (`project_id`, `request_id`, …) | — | Same fields post-I3 invoke |
| W1 workflow URLs | Staging vs prod hostnames | Config in n8n, not Laravel |

---

## Changed by I3

| Surface | Before | After |
|---------|--------|--------|
| `POST /api/ai/design-generations` | Public JSON | Bearer + verified + owned `project_id` |

---

## n8n operational impact

- **New human-driven tests:** obtain Sanctum token → use `project_id` from I2 project create.  
- **Automated nodes:** if any workflow calls design-generations directly, add auth header or route through Laravel with service user (future).  
- **Callback path:** no change if `project_id`/`request_id` match row created by authorized invoke.

---

## W2

Out of scope — remains OFF per roadmap.