# GOSME ACC — Phase K Deploy Script & Operator Verification (E10)

| Field | Value |
|-------|--------|
| **Version** | 1.0 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E10** deploy scripts & operators |
| **Related** | E9 CI/CD, E3 vm100, E2 Coolify preview, E4 manual scripts, E5 cron |
| **Method** | Read-only script/docs review; GitHub Actions metadata; SSH read-only (env **key names** only) |
| **E10 status** | **COMPLETE** (repo + live key-name pass); operator identity for manual paths **PARTIALLY VERIFIED** |
| **Migration** | **Not authorized** |

**Discovery timestamp (UTC):** 2026-12-17T00:02–00:03Z.

---

## 1. Executive summary

| Question | Answer |
|----------|--------|
| Can deploy scripts pass **`ADMIN_TOKEN`** into a container? | **Marketing prod:** yes, if non-empty after `production-build.env` / shell (`append_runtime_env_flags`, lines 54–63). **Preview:** **no** in script. **Laravel prod:** via copied host `.env` → compose `env_file`, not via deploy script literals |
| Do deploy scripts **call L1/L2**? | **No** — health checks only (`/api/health`); no `inquiries` or `grow-monthly` in deploy tree |
| Do scripts run **migrations**? | **No** `artisan migrate` in inspected deploy scripts |
| **Live marketing** Express (`vividworks-prod-site`, preview VPS) | **`ADMIN_TOKEN` absent** in container env keys; **`production-build.env` has no `ADMIN_TOKEN=` line** `[live E10]` |
| **Live Laravel prod** (vm100) | **`ADMIN_TOKEN` key present** in container env names; **`PLATFORM_ADMIN_ENABLED` absent**; runtime token **empty** per E3 (not re-probed for values) |
| **Staging API** (Coolify, preview VPS) | **`ADMIN_TOKEN` key present**; **`PLATFORM_ADMIN_ENABLED` absent** `[live E10]` |
| **Who runs deploys?** | **Preview:** GitHub Actions → SSH as preview VPS user — **execution evidenced** (Dec 2025–15 runs). **Marketing prod:** GHA last success **2026-12-07**; container release **2026-12-14** implies **later manual/remote** deploy — **operator not verified**. **Laravel prod API:** documented for **owner/operator workstation** running `deploy-prod-api-docker-image.sh` — **last run not evidenced** in E10 |

**Conclusion:** Deploy machinery **can** activate legacy Express L1 on marketing prod but **does not today**. Laravel prod inherits **`ADMIN_TOKEN`** from vm100 `.env` copy; effective legacy API remains **off** (E3). Residual risk: **operator** adds token to `production-build.env` or vm100 `.env` during a deploy without inventory update.

---

## 2. Deployment script inventory

| ID | Script | Target | User / role (documented) | Env loading | Container behavior | `ADMIN_TOKEN` to container | L1/L2 HTTP | DB migrate / state change |
|----|--------|--------|--------------------------|-------------|-------------------|---------------------------|------------|---------------------------|
| **D1** | `deploy/preview/vividpreview-deploy.sh` | `vividpreview-site` on `51.79.159.241` | VPS SSH user (`sudo docker`); GHA uploads script to `~/bin/vividpreview-deploy` | `preview-build.env` optional (`load_preview_build_env`, L16–27); Vite build-args from env | `docker rm -f` + `docker run`; rollback to previous image on health fail | **No** — only `NODE_ENV`, `PORT` (L80–85) | **No** | Replaces container; persistent volume N/A; **no** migrations |
| **D2** | `deploy/production/vividworks-prod-deploy.sh` | `vividworks-prod-site` on same VPS | Same VPS user + `sudo`; GHA or manual tarball pipe | `production-build.env` (`load_production_build_env`, L24–33); GHA passes `VITE_*` on stdin env | Volume `vividworks-prod-inquiries-data`; Traefik labels; go-live gate for apex (L90–99) | **Conditional** — `-e ADMIN_TOKEN=…` if non-empty (L54–63, L227–234) | **No** | Same as D1; data volume for file inquiries |
| **D3** | `docs/infrastructure/scripts/deploy-prod-api-docker-image.sh` | `vividworks-laravel-production` on **vm100** | Operator machine with `CURSOR_VM100_SSH_*` + `VIVIDPREVIEW_SSH_*` | Copies `/var/www/vividworks-api/.env` → `~/vividworks-api-docker/.env` (L130–137); `env_file` in compose | `docker compose up -d`; tarball or GHCR image | **Indirect** — full `.env` including `ADMIN_TOKEN` if present on host | **No** — local `curl` **health** only (L68–75, L141–148) | **Replaces** API container; **no** migrate in script |
| **D4** | `docs/infrastructure/scripts/vividworks-marketing-prod-deploy-remote.sh` | D2 on VPS | Cloud Agent / operator with preview SSH key | Ensures Vite lines in `production-build.env`; `sudo -E` pipe to D2 | Same as D2 | Same as D2 (does not add `ADMIN_TOKEN` lines) | **No** | Same as D2 |
| **D5** | `deploy/preview/bootstrap-server.sh` / `deploy/production/bootstrap-server.sh` | Install `~/bin/*-deploy` | Initial VPS setup | — | — | — | — | — |
| **D6** | `deploy/prod-api-laravel-docker/docker-compose.production.yml` | vm100 compose | Deploy user on vm100 | `env_file: .env` | Port `127.0.0.1:18080:80` | From `.env` file keys | — | `compose up` state change |

**Related docs:** `deploy/production/README.md`, `deploy/prod-api-laravel-docker/README.md`, `docs/operations/GOSME-PUBLISH-OPS-CHECKLIST-2026-12-12.md`.

---

## 3. Deployment execution pathway

```mermaid
flowchart TB
  subgraph gha [GitHub Actions]
    PD[preview-deploy.yml push main]
    PROD[production-deploy.yml workflow_dispatch]
    GHCR[laravel-docker-ghcr.yml]
  end
  subgraph vps [51.79.159.241]
    BIN_P[~/bin/vividpreview-deploy]
    BIN_M[~/bin/vividworks-prod-deploy]
    C_P[vividpreview-site]
    C_M[vividworks-prod-site]
    COOL[Coolify UI → staging API]
  end
  subgraph vm100 [vm100]
    SCRIPT[deploy-prod-api-docker-image.sh from laptop]
    C_L[vividworks-laravel-production]
  end
  PD -->|SSH tarball| BIN_P --> C_P
  PROD -->|SSH tarball + VITE_*| BIN_M --> C_M
  SCRIPT -->|scp image + compose| C_L
  GHCR -.->|image only; no auto vm100 swap| C_L
  COOL -.->|not git-scripted| staging
```

| Path | Exists | Referenced | Configured on host | Execution evidenced | Operator verified |
|------|--------|------------|--------------------|--------------------|-------------------|
| Preview auto deploy (D1 + PD) | **Yes** `[repo]` | `preview-deploy.yml` | `~/bin/vividpreview-deploy` mtime **2025-12-15** | Release `20261215T131503Z` aligns with GHA run **49548548300** / SHA `297a86ad` **2025-12-15** | **Service account:** GHA → VPS SSH user; **actor** `haizamk` on GitHub — **not** named human on shell |
| Marketing prod (D2 + PROD) | **Yes** | `production-deploy.yml` | `~/bin/vividworks-prod-deploy` mtime **2025-12-14** | Release `20261214T143810Z`; image `vividworks-prod:20261214T144253Z` — **after** last GHA prod run **2026-12-07** | **NOT VERIFIED** — likely **manual** `vividworks-marketing-prod-deploy-remote.sh` or SSH pipe; **owner acknowledgement PENDING** |
| Marketing prod manual remote (D4) | **Yes** | Ops docs / agent scripts | Same as D2 | **Inferred** Dec 14 deploy timing | **NOT VERIFIED** |
| Laravel prod API (D3) | **Yes** | AGENTS.md, publish checklist | vm100 `~/vividworks-api-docker` | Image `vividworks-laravel-production:b9d4761` (E3); **no** E10 timestamp for last `deploy-prod-api-docker-image.sh` run | **Documented:** operator with SSH keys — **PENDING** |
| Coolify staging API | **N/A script** | Coolify app id in I3 docs | Container `vividworks-platform-staging-api` | Container present `[live]` | Coolify operator / UI — **NOT VERIFIED** |
| vm100 cron | **No deploy script** | E5 | Health + B3 smoke wrappers | Crontab active `[live E10]` | Deploy user on vm100 — **not** L1/L2 |

**Evidence distinction:** Script presence ≠ execution. E10 ties execution to **release directories**, **container image tags**, **bin mtimes**, and **GHA run metadata** only.

---

## 4. Operator responsibility matrix

| Deploy surface | Documented operator / role | Trigger | Evidence source | Execution verified? | Owner ack |
|----------------|---------------------------|---------|-----------------|---------------------|-----------|
| **Preview marketing** | GitHub Actions + `VIVIDPREVIEW_SSH_KEY` → VPS user | `push` `main` | GHA runs; VPS releases | **Yes** (Dec 15, 2025) | **PENDING** (acceptable automation?) |
| **Marketing production** | Owner/docs: tagged **`workflow_dispatch`**; README warns apex needs `go_live_approval` | Manual GHA inputs | GHA run **47851544505** (2026-12-07); later VPS release **without** matching GHA in mirror | **Partial** — Dec 7 GHA yes; Dec 14 image **not** from listed GHA | **PENDING** |
| **Laravel production API** | Engineer with `CURSOR_VM100_SSH_*` + preview build host | Manual script invocation | Published ops checklists; image tag on vm100 | **Partial** (container running; script run date **unknown**) | **PENDING** |
| **Coolify staging** | Coolify project operator | UI redeploy | E1/E2 audits; live container | **Partial** (container up) | **PENDING** (O-H2, O3) |
| **Bootstrap** | One-time VPS setup | `bootstrap-server.sh` | Repo only | **NOT VERIFIED** | **PENDING** |

No SSH keys, passwords, or personal auth material recorded in this report.

---

## 5. Runtime container environment key-name matrix

**Method:** `docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}'` piped through `${line%%=*}` — **values never printed**.

| Host | Container | Image (inspect) | Inspect UTC | `ADMIN_TOKEN` | `PLATFORM_ADMIN_ENABLED` | Other GOSME-relevant keys (names only) |
|------|-----------|-----------------|-------------|---------------|--------------------------|----------------------------------------|
| `51.79.159.241` | `vividpreview-site` | `vividpreview:20261215T131503Z` | 2026-12-17T00:02:41Z | **Absent** | **Absent** | `NODE_ENV`, `PORT`, `VITE_*` (site, Laravel API, SaaS, contact) |
| `51.79.159.241` | `vividworks-prod-site` | `vividworks-prod:20261214T144253Z` | 2026-12-17T00:02:41Z | **Absent** | **Absent** | Same pattern; no `DATABASE_URL` in container keys |
| `51.79.159.241` | `vividworks-platform-staging-api` | `vividworks-platform-staging:20261128T142623Z` | 2026-12-17T00:03:05Z | **Present** | **Absent** | Laravel app keys via Coolify (see E1); not fully enumerated |
| vm100 | `vividworks-laravel-production` | `vividworks-laravel-production:b9d4761` | 2026-12-17T00:02:50Z | **Present** | **Absent** | `DB_*`, `APP_*`, `SITE_PUBLISH_*`, `VIVIDAI_*`, etc. |

### Host build env files (key **line** presence only — no values)

| File | `ADMIN_TOKEN=` line | `DATABASE_*` lines | `PLATFORM_ADMIN_ENABLED` |
|------|---------------------|--------------------|--------------------------|
| `~/vividpreview/preview-build.env` | **Absent** | **Absent** | **Absent** |
| `~/vividworks-prod/production-build.env` | **Absent** | **Absent** | **Absent** |

Aligns with E2/E9: marketing hosts do **not** currently configure legacy token in deploy bundle files.

---

## 6. Legacy token propagation assessment

| Propagation channel | Can enable legacy? | Live posture (E10) | Cross-ref |
|--------------------|-------------------|--------------------|-----------|
| GHA `production-deploy.yml` env | **No** — passes `VITE_*` only | N/A | E9 |
| VPS `production-build.env` + D2 | **Yes** if operator sets non-empty `ADMIN_TOKEN` | **No line present** | **R-05**, **R-11**, O-H1 **partially closed** (no key line) |
| D2 `DATABASE_URL` + volume | Express datastore path (not Laravel L1) | Not set on prod container | R-05 |
| D3 copy vm100 `.env` | **Yes** for Laravel L1/L2 if token non-empty | Key present; E3 **empty** runtime | **R-07**, E3 |
| Coolify staging env | **Yes** | **`ADMIN_TOKEN` present** in container keys | **R-06**, E1 |
| Cron / health scripts | **No** | E5 + vm100 crontab `[live]` | R-15 |

Deploy scripts are **dormant consumers** of L1/L2: they shape **availability** (token injection) but do not **invoke** legacy HTTP.

---

## 7. Production versus preview comparison

| Dimension | Preview (`vividpreview-deploy`) | Production marketing (`vividworks-prod-deploy`) | Laravel prod (`deploy-prod-api-docker-image`) |
|-----------|--------------------------------|------------------------------------------------|-----------------------------------------------|
| **Automation** | Every `main` push (GHA) | Tag + manual dispatch (docs); ad-hoc remote possible | Manual script / GHCR path |
| **Host** | Preview VPS | Same VPS (Traefik hosts differ) | vm100 |
| **Runtime stack** | Express Node | Express Node | Laravel in Docker |
| **`ADMIN_TOKEN` in script** | Not passed | Passed if env non-empty | Via `.env` file |
| **Live container token key** | Absent | Absent | Present (value empty per E3) |
| **Legacy L1 on public URL** | 404 without token (E2) | 404 without token (E2/E10) | 404 disabled (E3) |
| **L2 route** | N/A Express | N/A | Not in image `b9d4761` (E3) |

---

## 8. Cross-reference to R-01–R-15 and E1–E9

| Row / report | E10 update (inventory classifications unchanged unless noted) |
|--------------|---------------------------------------------------------------|
| **R-04** Preview Express | **Reconfirmed:** no `ADMIN_TOKEN` key on `vividpreview-site` after latest GHA deploy evidence |
| **R-05** Marketing prod Express | **Reconfirmed absent** token; **capability** remains in D2 |
| **R-07** Prod Laravel | D3 copies `.env`; container key present; legacy **off** at runtime (E3) |
| **R-11** Deploy script risk | **Verified** mechanism + **partial** execution evidence; **operator** still **NOT VERIFIED** for non-GHA prod deploy |
| **R-15** Automation | vm100 crontab health/smoke only — no deploy scripts |
| **O-H1** | **Partially verified:** no `ADMIN_TOKEN=` in `production-build.env`; does not prove operator never exports token in shell for one-off deploy |
| **O-H2** | Staging Coolify: **`ADMIN_TOKEN` key present** — values still owner-only |
| **O-C1** | Unchanged — Origin vs mirror |
| **E3** | Consistent with E10 vm100 key list |
| **E9** | GHA does not supply token; E10 adds **live** marketing confirmation |
| **E5** | Preview **no** deploy cron |
| **E4 E4-03** | Superseded for live posture by E10 host file + container inspect |

---

## 9. Outstanding owner confirmations

| ID | Item | Status |
|----|------|--------|
| O-E10-1 | Who ran marketing prod deploy **~2026-12-14** (release `20261214T143810Z`)? | **PENDING** |
| O-E10-2 | Last run of `deploy-prod-api-docker-image.sh` (commit / operator / date) | **PENDING** |
| O-E10-3 | Confirm intentional **empty** `ADMIN_TOKEN` on vm100 vs copy drift | **PENDING** (E3 U1) |
| O-E10-4 | Coolify staging: who may edit env and last legacy API use | **PENDING** |
| O-H1 / O-H2 / O-C1 | Carried from E9 | **PENDING** |
| O-E10-5 | Acknowledge deploy scripts **may** enable L1 if token added — acceptable until migration? | **PENDING** |

---

## 10. Recommended E11 next step

Per K-Gate 1 register **E11 — Admin SPA**:

1. Read-only repo verification (already largely in inventory **R-12** / C-11): confirm **no** `ADMIN_TOKEN`, no legacy L1/L2 client paths; document Sanctum / `platformAdminApi` only.
2. Optional: build artifact grep on `<vm100-deploy-ssh-user>/dist` if present locally — **no** deploy.
3. Deliverable: `GOSME-PHASE-K-ADMIN-SPA-LEGACY-CONSUMER-VERIFICATION-v1.0.md`.
4. Owner acknowledgement: Admin SPA **not** a legacy bearer consumer — checkbox on gate prep **E11**.

---

## 11. Verification limitations

- Deploy scripts **not executed**; no workflow dispatch or rerun.
- No container restart or recreate beyond read-only inspect.
- No env **values**, secrets, SSH keys, or full `docker inspect` JSON.
- GHA **logs** not downloaded (metadata only).
- GitHub mirror may lag Origin; prod deploy on Dec 14 may be undocumented in visible GHA history.
- Coolify DB/UI env for staging not enumerated beyond targeted keys on running container.
- MDR v1.2 and Phase J report **unchanged**.
- No commit, push, or configuration changes.
- Uncommitted work preserved.

---

## 12. Workflow run history (deploy-related sample)

Source: `haizamk/vividworks-site` GitHub API, read-only.

| Workflow | Run ID | Event | SHA (short) | Conclusion | Date (UTC) | Notes |
|----------|--------|-------|-------------|------------|------------|-------|
| Deploy preview | 49548548300 | push | `297a86ad` | success | 2025-12-15 | Matches preview release stamp `20261215T131503Z` |
| Deploy preview | 49465465268 | push | `a21af27b` | success | 2025-12-15 | — |
| Deploy marketing production | 47851544505 | workflow_dispatch | `83bcbe51` | success | 2026-12-07 | Latest listed prod GHA success |
| Deploy marketing production | 47850819646 | workflow_dispatch | `bd0d8747` | success | 2026-12-07 | Apex / go-live related docs in commit message |

**Gap:** No mirror GHA prod deploy between **2026-12-07** and **2026-12-14** prod container stamp — supports **non-GHA** execution path for Dec 14 marketing image.

---

## 13. Operational integrity confirmation

Read-only repository review, filtered container env key extraction, and GitHub workflow metadata only. No legacy production API calls with bearer tokens. No secret values stored in this document.