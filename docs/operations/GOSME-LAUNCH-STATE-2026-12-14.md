# GOSME — launch state (consolidated, 2026-12-14 evening)

**Purpose:** Single posture record after **LAUNCH-READY-1 (Mode B)** acceptance, **OD-11 Mode A** amendment, **Gate 2 / Gate 3**, and owner pilot **`ayamkhairul`**.

Older documents remain authoritative for **history**; where they still say “prod W1 OFF” only, prefer **this file** and **Mode A** amendment for current claims.

---

## Current launch posture

| Topic | State | Evidence |
|-------|--------|----------|
| **LAUNCH-READY-1** | **ACCEPTED** (Mode B checklist) | `GOSME-LAUNCH-READY-1-ACCEPTANCE-2026-12-14.md` |
| **OD-11** | **Mode A** for production W1 | `GOSME-OD-11-MODE-A-AMENDMENT-2026-12-14.md` |
| **Gate 2 / W1 prod** | **ON** | `GOSME-GATE2-EXEC-1-ACCEPTANCE-2026-12-14.md`, vm100 `HttpDesignInvokeStub` |
| **Gate 3** | **PASS** (controlled prod generation) | `prod-gate3-w1-verify-e2e.sh` record in GATE2 exec acceptance |
| **Owner prod pilot** | **LIVE** | `GOSME-PILOT-SIGNOFF-ayamkhairul-2026-12-14.md` → https://ayamkhairul.gosme.my/ |
| **W2 async** | **OFF** | n8n `sdbCW1olkS0QeMFf` inactive |
| **ENT-FREE-1** | **ENFORCED** in Laravel + SPA copy | `FreePlanEntitlementEnforcer`, OD-3 |
| **GOSME SaaS host** | **`gosme.my`** | OD-2 partial; build args in `gosme-saas-apex-deploy.sh` |
| **Marketing → gosme CTAs** | **Deploy + verify** | `GOSME-MKT-CTA-BRIDGE-2026-12-14.md` |
| **OD-2 bearer persistence** | **`localStorage` on gosme.my** | `authSession.ts` |
| **PREVIEW-URL-1 SPA** | **`/studio/preview` + inlined CSS** | `GenerationPreviewPage.tsx` |
| **Studio project flow (Trek A)** | **Laman → editor/pratonton; Grapes baca HTML** | `GOSME-STUDIO-PROJECT-FLOW-2026-12-14.md` |
| **Grapes draf API + Trek C smoke** | **Kod siap** — tunggu migrate API + redeploy SPA untuk prod | `GOSME-GRAPES-DRAFT-API-2026-12-14.md`, `GOSME-PROD-SMOKE-E2E-STUDIO-2026-12-14.md` |
| **Frontpage auth CTA** | **Log masuk ↔ Papan pemuka on `gosme.my/`** | `Navbar.tsx`, `useAuthSession` snapshot fix |

---

## Customer capability (today)

| Step | Production |
|------|------------|
| Register / verify / login | **Yes** — `api.vividworks.my` |
| Onboard + project | **Yes** |
| AI design-generation (W1 sync) | **Yes** — subject to **free** quota |
| Publish `{slug}.gosme.my` | **Yes** |
| GrapesJS editor | **Draf HTML ke API** (bukan SiteSpec round-trip; OD-8 N) — [`GOSME-GRAPES-DRAFT-API-2026-12-14.md`](./GOSME-GRAPES-DRAFT-API-2026-12-14.md); pemasangan: [`GOSME-GRAPESJS-SPIKE-INSTALL-GUIDE-2026-12-14.md`](./GOSME-GRAPESJS-SPIKE-INSTALL-GUIDE-2026-12-14.md) |

---

## Superseded claims (do not repeat in new docs)

| Stale claim | Replacement |
|-------------|-------------|
| “Production W1 OFF only” | Mode A ON since 2026-12-14 Gate 2 |
| “Customers must use staging for SiteSpec AI” | **gosme.my** + prod API when `VITE_PROD_W1_ENABLED=true` on SPA build |
| Pilot only `gosme-pilot-khairul-dec12` | Add **`ayamkhairul`** owner pilot |

---

## Sign-off

| Record | Owner | Date (UTC) |
|--------|-------|------------|
| Launch state consolidated | Khairul Haizam | 2026-12-14 |