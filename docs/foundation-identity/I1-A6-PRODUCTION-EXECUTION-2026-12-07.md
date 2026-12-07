# I1 A6 — Production execution

**Tarikh:** 7 December 2026 (MYT)  
**Owner:** Khairul — G4 approved after PR **#32** merged.

---

## Gates

| # | Gate | Status |
|---|------|--------|
| G1–G3 | (unchanged) | **Done** |
| G4 | Owner prod identity migrate | **Done** 7 Dec 2026 |
| G5 | Pre-migrate backup | **Done** — hub `/var/backups/vividworks/pre-i1-a6-20261207T000525Z.sql.gz` |
| G6 | Resend prod domain + env | **Done** 7 Dec 2026 — `MAIL_MAILER=resend`, `RESEND_API_KEY`, `noreply@mail.vividworks.my` on vm100 |
| G7 | `APP_URL` / `FRONTEND_URL` | **Done** — `https://api.vividworks.my`, `https://vividworks.my` |
| G8 | Marketing prod `/reset-password` | **Done** — tag `marketing-prod/v2026.12.07.2` @ `83bcbe5`; `VITE_LARAVEL_API_URL` + Docker cache fix; reset UI verified in browser |

---

## Actions on vm100 (API)

| Step | Result |
|------|--------|
| Laravel I1 overlay + `migrate --force` | **Done** (morning 7 Dec) |
| `php8.4-fpm` reload | **Done** — sudoers drop-in for agent SSH user |
| Resend + verify E2E | **Done** — owner inbox verify (`E-mel disahkan.`), login `email_verified: true` |
| Password reset | **Done** — `POST /api/reset-password` **200** (API); forgot/reset mail **delivered** |
| `POST /api/register` via nginx | **422** empty body / **201** valid; not **503** |

---

## Marketing production (G8)

| Item | Value |
|------|--------|
| Release tag | `marketing-prod/v2026.12.07.2` |
| Source | `main` @ `83bcbe5` |
| Deploy | GHA `production-deploy.yml` with `routing_host=vividworks.my`, `go_live_approval=approved-by-owner` |
| Image | `vividworks-prod:20261207T1439*` (VPS) |
| Traefik | `Host(vividworks.my) \|\| Host(marketing-prod-candidate…sslip.io)` |

**Ops note:** Pushing tag `marketing-prod/v*` also triggers the workflow with **candidate-only** routing and can drop apex Traefik labels (short **503** on `vividworks.my`). After tag push, re-run **workflow_dispatch** with apex + `approved-by-owner`, or avoid tag `push` until after apex deploy.

---

## P0 milestone

**Production I1 closed** on `api.vividworks.my` + marketing reset UI (7 Dec 2026) — register/verify/login/forgot/reset proven (API + browser). **Out of scope:** I2, I3, public marketing registration CTA, F1 prod guards.

---

## Owner E2E (record)

| Step | Result |
|------|--------|
| Register / verify / login | **Pass** (`vpsrush@gmail.com` test user) |
| Reset via UI `vividworks.my/reset-password` | Route **live** after G8 deploy; incomplete link shows BM error (expected without token) |
| Reset via API | **Pass** |

---

## Document control

| Version | Date (MYT) | Change |
|---------|------------|--------|
| 0.1 | 2026-12-07 | G4 + migrate; POST/nginx blocker; Resend env pending |
| 0.2 | 2026-12-07 | Resend, fpm reload, marketing `v2026.12.07.1`, E2E pass |