# I3 staging deploy + HTTP acceptance (B1–B6)

**Date:** 8 December 2026 (MYT)  
**Canonical commit:** `0701c68` (PR #44)  
**Production:** Not touched.

---

## 1. Deploy

| Step | Detail |
|------|--------|
| GitHub mirror | `haizamk/vividworks-site` `main` @ `0701c68` (mirror push after Origin merge) |
| Coolify app | `cuasxybecmgbxocno5unto0x` |
| Deployment UUID | `uxm9uuiykoawlvcmvke38ait` |
| Image | `cuasxybecmgbxocno5unto0x:0701c687cb2d53ce51b09f265a3b8805af4323f2` |
| Health | `GET /api/health` → **200** |

---

## 2. HTTP acceptance (B1–B6)

**Run:** `20261208T043636Z`  
**Script:** `docs/infrastructure/scripts/i3-staging-b1-b6-acceptance.sh`  
**Evidence JSON:** agent artifact `i3-staging-acceptance/i3-b1-b6-results.json`

| # | Scenario | Expected | Observed | Pass |
|---|----------|----------|----------|------|
| B1 | Anonymous invoke | 401 | **401** | ✅ |
| B2 | Unverified user | 403 | **403** | ✅ |
| B3 | Verified, not onboarded | 403 | **403** | ✅ |
| B4 | Foreign `project_id` | 403 | **403** | ✅ |
| B5 | Own `project_id` | 200/202 | **200** (F1 mock `unknown`) | ✅ |
| B6 | Callback secret auth | 401 without/wrong secret; not 401 with valid | **401** / **401** / **422** | ✅ |

**Notes**

- B5 sample: `delivery_classification: unknown`, `status: invoking` (default `UnknownDesignInvokeStub` on staging).

---

## 3. B1 without `Accept` (follow-up deploy)

| Commit | Image / deploy | `POST /api/ai/design-generations` (JSON body, no `Accept`) |
|--------|----------------|------------------------------------------------------------|
| `774e68a` | `l4ppm1n70qkjiptmthzcf3kj` | **401** `Unauthenticated.` |

`redirectGuestsTo` returns `null` for all guests (API-first) after merge of #45 follow-up on `main`.