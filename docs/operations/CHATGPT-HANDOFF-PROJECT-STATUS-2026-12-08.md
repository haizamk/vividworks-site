# ChatGPT (Guru) handoff — VividWorks status

**Date:** 8 December 2026 (MYT)  
**Canonical repo:** `khairul-haizam/vividworks-site` (`main` @ `02d002d` after PR #42)  
**Mirror:** `haizamk/vividworks-site`

---

## Completed

| Milestone | Evidence |
|-----------|----------|
| **4M / Central PG** | Minimum complete; staging + prod on hub |
| **I1 production** | A6 closed 7 Dec 2026 |
| **I2 canonical** | Merged PR #40 → `ff3bb4d` |
| **I2 staging** | Image `b8fefc2`; D1–D7 HTTP **PASS**; deploy log PR #41 |
| **I2 concurrency** | 4 parallel onboard → 1 tenant (8 Dec) |
| **I3 spike** | `docs/foundation-identity/I3-*.md` (audit only, 8 Dec) |

---

## In progress / blocked

| Item | State |
|------|--------|
| **Coolify → vividworks-site** | **Blocked** — need Laravel Dockerfile port from stitch ([I2-COOLIFY-SOURCE-CONSOLIDATION-NOTE.md](../foundation-identity/I2-COOLIFY-SOURCE-CONSOLIDATION-NOTE.md)) |
| **I3 implementation** | Spike approved path: staging middleware + ownership |
| **Prod I2** | Draft gate only ([I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md](../foundation-identity/I2-PRODUCTION-GATE-CHECKLIST-2026-12-08.md)) — **no G5** |

---

## Architecture (closed)

- **D-PROJECT-COL**, **D-TENANT-RES**, **D-EMAIL-V**, **D-PHASE-SUB**, **D-LEGACY-47**

---

## Suggested Guru next prompts

1. Review I3 API contract + legacy orphan policy for F1.  
2. Approve I3 staging implementation gate vs parallel Dockerfile port.  
3. Prod I2: require I3 on staging first? (recommended yes in draft gate G3).  
4. Optional: `subscriptions` partial unique index (not in I2 merge).

---

## Do not

- Supabase as live DB path  
- Prod migrate without G5  
- Merge prod F1 public invoke with I3 skipped