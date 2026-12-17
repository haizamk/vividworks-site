# GOSME ACC — Phase K Termius & Operator Workflow Verification (E6)

| Field | Value |
|-------|--------|
| **Version** | 1.3 |
| **Date** | 17 December 2026 |
| **Owner** | Khairul |
| **Workstream** | K-Gate 1 — **E6** Termius & operator workflows |
| **Related** | E4, E5, `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md`, `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0.md`, `GOSME-PHASE-K-K-GATE-1-READINESS-REPORT-v1.0.md` |
| **Method** | Read-only repository documentation review; supplementary **Cursor transcript / terminal record** review; **read-only SSH** shell-history and log grep on authorized hosts (**2026-12-17**) — **no** Termius mobile/cloud, laptop, or credential access |
| **E6 status** | **PARTIALLY VERIFIED — NOT COMPLETE** — owner **A1–A8 / OQ-E6-*** **recorded** on acknowledgement sheet v1.1; **formal signature**, **A2**, **A3**, and Coolify attribution gaps remain |
| **Migration** | **Not authorized** |

### Classification (this document)

| Label | Meaning |
|-------|---------|
| **ACTIVE** | Owner or evidence confirms current L1/L2 or `ADMIN_TOKEN` use |
| **INACTIVE** | Owner or evidence confirms no such use |
| **UNKNOWN** | Possible consumer; no owner confirmation |
| **DOCUMENTATION ONLY** | Repo describes procedure; runtime not confirmed |

**Evidence:** `[repo]` · `[cursor]` Cloud Agent transcript / Shell records · `[live]` read-only SSH (hosts below) · cross-ref E1–E5.

**Discovery timestamps (UTC):** **2026-12-16** (static doc review) · **2026-12-17** (Cursor / SSH legacy-usage pass §4) · **2026-12-17** (E6 finalization + n8n API inventory E5 §15 + owner attestations sheet v1.1).

**Ops note:** Cursor executes ordinary SSH/API commands independently. Commands requiring **sudo** on vm100/preview may require **owner handoff** — inspected server state is **not** automatically attributed to the owner.

**Important:** Missing shell-history or log matches **do not** prove L1/L2 were never executed. Absence of evidence is **not** operator **INACTIVE**.

---

## 1. Executive summary

Phase K **E6** closes the **repository-documented** side of operator workflows (Termius R10, README curls, M3 runbook, staging checklists) and records **owner acknowledgement** status for private tooling (Termius snippets, laptops, Postman/Insomnia, local `.env` files).

| Finding | Classification |
|---------|----------------|
| In-repo **Termius** runbook (A4.5 R10) | **DOCUMENTATION ONLY** — vm100 `.env` creation; **no** documented L1/L2 curl in Termius blocks |
| **README** L1 curl example | **DOCUMENTATION ONLY** — wrong host for Laravel L1 today (preview Express) |
| **M3 Grow Monthly** runbook L2 | **DOCUMENTATION ONLY** — staging optional catalog PUT |
| **Owner laptop / Termius sync / API clients** | **PARTIALLY VERIFIED** — owner **A4–A8** mostly **INACTIVE**; **A2/A3** **UNKNOWN** (sheet v1.1) |
| **Termius mobile / private sync (operator)** | **PARTIALLY VERIFIED** — **A1** SSH confirmed, **no** L1/L2 snippets; **`ADMIN_TOKEN` env UNKNOWN** (**A2**) |
| **Cursor Cloud Agent — unauthenticated L1/L2 probes** | **CONFIRMED** (audit traffic only; §4.2) — **not** legacy bearer ops |
| **Cursor — live authenticated legacy `ADMIN_TOKEN` HTTP** | **NOT FOUND** in inspected Cursor history (§4.3) |
| **Cursor — PHPUnit L1/L2** | **CONFIRMED** in-process tests only — **not** live staging/production HTTP (§4.4) |
| **E5 outstanding items** | **Unresolved** (listed §6) |

Missing owner responses **do not** prove absence of consumers. Treat **R-10**, **R-14**, and manual ops as **possibly active** until Khairul signs the acknowledgement table (§2).

---

## 2. Owner acknowledgement status (E6-01)

Owner responses recorded **2026-12-17** on `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.1` (v1.0 filename). **Formal signature** still **pending**. Detail table lives on the sheet; summary below.

| # | Topic | Owner response (summary) | L1 | L2 | Formal sign |
|---|--------|-------------------------|----|----|-------------|
| **A1** | Termius mobile SSH; snippets | Preview VPS + vm100; **no** L1/L2 snippets; Cursor SSH separate | INACTIVE | INACTIVE | Pending |
| **A2** | Termius `ADMIN_TOKEN` env | **UNKNOWN** (owner unsure) | UNKNOWN | UNKNOWN | Pending |
| **A3** | Personal scripts | No active laptop believed; scripts **UNKNOWN** | UNKNOWN | UNKNOWN | Pending |
| **A4** | Saved curls | **None** | INACTIVE | INACTIVE | Pending |
| **A5** | Personal `.env` | **No** VividWorks `ADMIN_TOKEN` | no | no | Pending |
| **A6** | Postman/Insomnia | **No** L1/L2 usage | INACTIVE | INACTIVE | Pending |
| **A7** | Manual API (90d) | **No** owner manual L1/L2 | INACTIVE | INACTIVE | Pending |
| **A8** | M3 L2 PUT | **No** manual L2 catalog update | INACTIVE | INACTIVE | Pending |

**Owner sign-off block:**

| Name | Date | Attestation summary |
|------|------|---------------------|
| Khairul | | Responses recorded v1.1; **signature pending** |

---

## 3. Termius documentation findings (E6-02)

### 3.1 Primary artifact

| File | Purpose |
|------|---------|
| `docs/runbooks/A4.5-termius-env-creation-R10.md` | **A4.5 R10** — production `.env` install on **vm100** via Termius copy-paste blocks |

### 3.2 Saved host references (`[repo]`)

| Reference | Value |
|-----------|--------|
| Expected hostname | `vividworks-vm100` |
| `APP_ROOT` | `/var/www/vividworks-api` |
| Public API URL in template | `https://api.vividworks.my` |
| Rollback companion | `docs/runbooks/A4.5-R8-rollback-assessment.sh` (lists `ADMIN_TOKEN` as **canonical secret key name** — assessment only) |

No Termius **host profile export** or snippet library exists in git.

### 3.3 Environment variable template (`[repo]`)

| Variable | In R10 template | Legacy L1/L2 relevance |
|----------|-----------------|---------------------------|
| `ADMIN_TOKEN=` | Present, default **empty** | Same env var as Laravel legacy bearer; owner may set on vm during Phase 3 |
| `VIVIDAI_*` | Present, default empty | Not L1/L2 |
| `DB_PASSWORD` | Empty — `sudoedit` on VM | Not L1/L2 |

Guidance: *Leave `ADMIN_TOKEN=` empty unless owner explicitly sets* — **DOCUMENTATION ONLY**.

### 3.4 Documented API / HTTP procedures in Termius blocks

| Phase | HTTP action | Path | L1/L2? |
|-------|-------------|------|--------|
| 0 — Preconditions | `curl` HTTPS | `https://api.vividworks.my/` | **No** — expects **503** maintenance gate |
| 6 — Re-verify gate | Same pattern | Root URL **503** check | **No** |

**No** Termius block documents `GET /api/inquiries` or `PUT …/sandbox-catalog/grow-monthly`.

### 3.5 Applicability today (`[repo]` + cross-ref E3)

| Topic | Still applicable? | Notes |
|-------|-------------------|-------|
| R10 vm100 `.env` creation flow | **Partially** | Production API runs **Docker** + compose path per E3; php-fpm-only steps may be historical |
| `ADMIN_TOKEN` in production `.env` | **Partially** | E3: key present in files but **runtime empty** — L1 returns **404** |
| 503 gate checks | **UNKNOWN** | May differ post–Gate 1 / Docker cutover — owner re-validate before execution |

**E6-02 classification:** **DOCUMENTATION ONLY** for Termius; **not** a documented L1/L2 consumer in repository text.

---

## 4. Cursor / SSH legacy usage verification (E6-06)

Supplementary pass: **GOSME Phase K — E6 Termius / SSH legacy usage verification (read-only)** (**2026-12-17 UTC**). Records what was **actually executed** vs **documented** vs **unauthenticated probes**. Does **not** change owner acknowledgement or residual-risk registers without owner confirmation (**R-14** remains **UNKNOWN**).

### 4.1 Inspected SSH hosts and accounts (names only)

| Host | Account / context | Checks performed |
|------|-------------------|------------------|
| Preview / Coolify VPS `51.79.159.241` | `VIVIDPREVIEW_SSH_USER` (preview deploy user) | Deploy-user shell history grep for L1/L2 path strings (redacted); Traefik `coolify-proxy` access log substring counts |
| Production app VM `vividworks-vm100` | `CURSOR_VM100_SSH_USER` (deploy user) | Deploy-user `~/.bash_history` grep; **sudo** nginx `access.log` L1/L2 line counts (current file; archives per E3) |

**Not inspected:** Termius **mobile** app, Termius cloud sync, operator phone, laptop shells, Postman/Insomnia, other SSH users, secret values, `.env` contents.

### 4.2 Cursor — confirmed **unauthenticated** live HTTP probes (separate from legacy bearer use)

During Phase K **E1/E2/E3** (~**2026-12-16**), Cursor **Shell** over **SSH** ran **`curl` without `Authorization`** against public or localhost URLs including:

| Endpoint | Example context | Classification |
|----------|-----------------|----------------|
| **L1** `GET /api/inquiries` | Preview VPS → `preview.vividworks.my`, `api-staging.vividworks.my`, `vividworks.my`; vm100 → `127.0.0.1:18080` | **CONFIRMED** audit probe — **not** authenticated legacy consumer behavior |
| **L2** `PUT …/sandbox-catalog/grow-monthly` | Preview VPS → staging (and platform-staging variant) without bearer | **CONFIRMED** audit probe — **not** authenticated legacy consumer behavior |

These probes prove **route reachability** (e.g. **401** / **404**), **not** successful **legacy `ADMIN_TOKEN` / inquiries bearer** operation.

### 4.3 Cursor — authenticated **legacy** HTTP on live APIs

| Check | L1 | L2 |
|-------|----|----|
| Inspected Cursor transcript / Shell records for live HTTP `curl` (or equivalent) using **legacy inquiries bearer** / **`ADMIN_TOKEN`** against staging or production | **NOT FOUND** | **NOT FOUND** |

**Explicit finding:** **No live authenticated legacy `ADMIN_TOKEN` request** was found in the **inspected** Cursor history for either endpoint.

Other bearer HTTP in the same transcript (e.g. M3 **Sanctum** tokens on `/api/tenant`, `/api/billing/grow-monthly/consent`) is **out of scope** for legacy L1/L2.

### 4.4 Cursor — PHPUnit (separate from live HTTP)

| Endpoint | Evidence | Classification |
|----------|----------|----------------|
| **L1** | `InquiryApiTest` / platform dual tests — `getJson('/api/inquiries', …)` with **test** bearer from `phpunit.xml` (~**2026-12-16** Phase J) | **CONFIRMED** — **in-process** Laravel HTTP tests (sqlite **:memory:**), **not** live API |
| **L2** | `./vendor/bin/phpunit tests/Feature/Billing/` including `BillingSandboxCatalogTokenTest` — `putJson` on L2 path (~**Dec 15–16 2026** M3) | **CONFIRMED** — **in-process** tests, **not** live API |

PHPUnit is **R-02** / **R-03** inventory scope — not Termius operator workflow proof.

### 4.5 Operator / Termius mobile execution

| Channel | L1 | L2 |
|---------|----|----|
| **Operator via Termius mobile** (owner-confirmed current practice) | **UNKNOWN** | **UNKNOWN** |
| **Deploy-user shell history** (preview VPS, vm100) | **NOT FOUND** — no matching lines in **this** grep pass | **NOT FOUND** — same |

**NOT FOUND** in server shell history **does not** prove the operator never ran L1/L2 (history may be disabled, truncated, on another account, or commands run only from **mobile Termius** / another device).

### 4.6 Server log correlation (limitations)

| Source | Period (approx.) | L1 | L2 | Notes |
|--------|-------------------|----|----|-------|
| Traefik `coolify-proxy` | E5 **2026-12-16** active log | Sparse lines (incl. **401** probes) | Sparse lines (**401** / **404** probes) | **Unauthenticated** probe mix; **no** operator identity |
| Traefik active log | E6-06 **2026-12-17** | **0** path matches | **0** path matches | Post-rotation window; **not** lifetime |
| vm100 nginx | E3 + E6-06 **sudo** read | **0** in reviewed files/archives | **0** | Does not prove zero historical use |

Log evidence **does not** establish authenticated legacy bearer success or attribute calls to the owner vs Cursor vs third parties.

### 4.7 Evidence limitations (summary)

- Termius **mobile** and private snippets **not** accessible from repository or server SSH.  
- Shell history absence **≠** proof of no prior execution.  
- Traefik/nginx gaps, rotation, and Cloudflare edges limit historical attribution.  
- This pass **does not** upgrade **R-14**, **RR-***, or owner acknowledgement rows.

---

## 5. Laptop / operator inventory (E6-03)

No **sanitized owner-provided** evidence was supplied in this task (no Termius export, no Postman collection names, no laptop script paths).

| Consumer (from E4/E5/inventory) | Sanitized evidence received? | Classification |
|--------------------------------|------------------------------|----------------|
| **R-14** Owner laptop / manual curl | **No** | **UNKNOWN** |
| **R-10** Termius synced config | **No** | **UNKNOWN** (repo: **DOCUMENTATION ONLY** for R10 file) |
| **R-09** README-trained human curl | **No** | **UNKNOWN** (repo: **DOCUMENTATION ONLY**) |
| **R-08** M3 operator L2 procedure | **No** | **UNKNOWN** (repo: **DOCUMENTATION ONLY**) |
| **R-11** Operator running `vividworks-prod-deploy.sh` | **No** | **UNKNOWN** |

### What owner should provide to close UNKNOWN rows (no secrets)

1. **Termius:** Host **names** + snippet **titles** only; mark each ACTIVE/INACTIVE for L1/L2.  
2. **Curl:** List of **saved command titles** and target **hostnames** (redact bearer tokens).  
3. **Postman/Insomnia:** Collection **names** and request **paths** (not auth headers).  
4. **Local `.env`:** Machine role (e.g. dev laptop) and whether `ADMIN_TOKEN` key is **set** (yes/no).  
5. **M3:** Last date L2 used on staging (if ever), operator initials.

---

## 6. E5 unresolved items (E6-04) — carry-over status

Cross-ref **E5 §14** addendum. **UNRESOLVED** remains where evidence is insufficient.

| # | Item | Status in E6 (2026-12-17) |
|---|------|---------------------------|
| 1 | Deployed **n8n** workflow inventory | **VERIFIED** (read-only API **2026-12-17**) — **14** workflows; **no** L1/L2 paths or token parameter names in graphs (E5 §15). **Duplicate inactive** GOSME health-monitor copies remain cleanup candidates (no edits this task). |
| 2 | **GitHub Actions secret names** | **PARTIALLY VERIFIED** — `haizamk/vividworks-site` repo secrets enumerated (**2** names; **no** legacy tokens). **Org** + **Origin** + **environment** secret stores **NOT VERIFIED** (OQ-E6-6 **UNKNOWN**). |
| 3 | **Coolify UI** scheduled task confirmation | **UNRESOLVED** for **UI** — on-disk apps: **no** schedule fields; staging `ADMIN_TOKEN` **key** on disk/container; **who configured: UNKNOWN** (OQ-E6-4). |
| 4 | **vm100 nginx** L1/L2 log correlation | **PARTIALLY VERIFIED** — gzip archives **0** L1; aligns E3; **not** lifetime proof |
| 5 | **Traefik caller identity** for sparse L1/L2 lines | **PARTIALLY NARROWED** — owner **OQ-E6-3**: Dec 2026 staging Traefik L1 traffic includes **Cursor audits**; other clients **UNKNOWN** |

---

## 7. Updated consumer register references (E6-05)

See `GOSME-PHASE-K-EXTERNAL-CONSUMER-INVENTORY-v1.0.md` updates:

| Row | E6 linkage |
|-----|------------|
| **R-10** | Termius R10 doc — **DOCUMENTATION ONLY**; device sync **UNKNOWN** / acknowledgement **pending** |
| **R-14** | Laptop/manual — **UNKNOWN** / acknowledgement **pending** |
| **R-15** | n8n deployed graphs **VERIFIED** **INACTIVE** for L1/L2; GH secret names **partial** (mirror repo only) |

Cross-refs: **E4** (`E4-09`, `E4-24`), **E5** (cron/n8n), **E1–E3** (live hosts).

---

## 8. E6 completion status

| Gate-prep E6 checkbox | Met? |
|----------------------|------|
| Repository Termius/runbook review | **Yes** |
| Cursor / SSH legacy-usage pass documented (§4) | **Yes** |
| Owner acknowledgement (§2) | **Partial** — **A1–A8** / **OQ-E6-*** recorded; **signature** **pending**; **A2/A3** **UNKNOWN** |
| Laptop/API client inventory | **Partial** — owner denies Postman/curls/manual L1/L2; laptop scripts **UNKNOWN** |

**E6:** **PARTIALLY VERIFIED — NOT COMPLETE**. **Not** marked **VERIFIED**.

---

## 9. Remaining owner actions

1. Complete **`GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0.md`** (A1–A8 + OQ-E6-*).  
2. Provide **§5** sanitized inventories (snippet/collection **names** only).  
3. Owner-close **§6** items still **UNRESOLVED** (n8n export, GH org secret **names**, Coolify UI, Traefik attribution).  
4. Sign gate-prep **§2.2 E6** when satisfied.  
5. For any **ACTIVE** manual consumer, assign migration ID from `GOSME-PHASE-K-OWNER-GATE-PREPARATION-v1.0.md` §6.

---

## 10. Operational integrity confirmation

**Original E6 doc pass (2026-12-16):**

- No Termius, laptop, or API client systems were accessed.  
- No legacy L1/L2 HTTP requests were sent from that pass.  
- No token or secret values were read or recorded.  

**E6-06 read-only investigation (2026-12-17, summarized §4):**

- Authorized SSH read-only history/log grep only; **no** new L1/L2 HTTP requests in that pass.  
- **No** Termius mobile or operator device access.  

**E6 finalization (v1.2, 2026-12-17):**

- Read-only SSH / public **n8n healthz** for E5 carry-over (see §11); **no** L1/L2 requests.  
- **Documentation** updates to E5 §14, E6 sheet, K-Gate 1 readiness report.  

**Prior doc-only edit (v1.1):**

- No **R-14** or residual-risk register changes without owner confirmation.  
- Master Design Record v1.2 and Phase J owner review **not** modified.  
- No commit, push, or deploy.

---

## 11. E6 finalization & cross-audit alignment (2026-12-17)

### 11.1 Consistency review (E4, E5, E7–E12, inventory)

| Source | E6 alignment |
|--------|----------------|
| **E4** | No in-repo curl scripts for L1/L2; README/M3 **DOCUMENTATION ONLY** — matches E6 §3 / §5 |
| **E5** | Crons **INACTIVE**; n8n inventory **VERIFIED** §15 — **no** L1/L2 consumer; org GH secrets **NOT VERIFIED** |
| **E7** | Live consumer behavior **PARTIALLY VERIFIED** — does not upgrade E6 operator **UNKNOWN** |
| **E8** | No internal Artisan caller — does not disprove Termius/mobile |
| **E9** | Workflow YAML clean; GH **secret names** still owner/OQ-E6-6 |
| **E10** | Deploy scripts do not HTTP-call L1/L2 — R-11 capability only |
| **E11** | Not legacy consumer |
| **E12** | Docs **DOCUMENTATION ONLY**; human use **UNKNOWN** |
| **Inventory** | R-10, R-14 **UNKNOWN** unchanged; R-13 staging Coolify **NOT VERIFIED** + on-disk `ADMIN_TOKEN` **key** (E5 §14) |

No technical contradiction required changing **UNKNOWN** / **UNRESOLVED** labels.

### 11.2 E6 acceptance criteria (gate-prep)

| Criterion | Met? |
|-----------|------|
| Repository Termius/runbook review | **Yes** |
| Cursor / SSH technical pass (§4) | **Yes** |
| Owner acknowledgement A1–A8 | **Partial** — sheet **v1.1**; **signature** pending |
| Sanitized Termius/mobile/Postman inventory | **Partial** — recorded on sheet; **A2/A3** gaps |
| E5 gaps fully closed | **No** — org GH secrets, Coolify UI, duplicate n8n workflows (see §6) |

**E6 technical work:** **Complete** for authorized read-only scope.  
**E6 workstream:** **PARTIALLY VERIFIED — NOT COMPLETE** until owner criteria above are met.

### 11.3 Deliverables for owner review

| Document | Purpose |
|----------|---------|
| `GOSME-PHASE-K-E6-OWNER-ACKNOWLEDGEMENT-SHEET-v1.0.md` | Sign A1–A8 |
| `GOSME-PHASE-K-K-GATE-1-READINESS-REPORT-v1.0.md` | Gate blockers |
| `GOSME-PHASE-K-OWNER-ACKNOWLEDGEMENT-AND-RESIDUAL-RISK-ACCEPTANCE-v1.0.md` | RR-*, E ack, gates |