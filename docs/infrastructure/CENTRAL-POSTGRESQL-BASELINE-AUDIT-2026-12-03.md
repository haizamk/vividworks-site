# Central PostgreSQL Server — Infrastructure Baseline Audit

**Date (UTC):** 3 December 2026  
**Mode:** Read-only (no SSH mutations, no PostgreSQL reconfiguration, no firewall changes)  
**Owner:** Khairul  
**Prepared from:** Owner-verified installation audit (this document is the authoritative handoff for the Central PG VPS until a live re-audit is recorded)

**Purpose:** Record **verified infrastructure facts** on the new Central PostgreSQL VPS, separate from **planned architecture** and **migration work not yet completed** (especially VividWorks / Supabase).

---

## 1. Executive summary

| Layer | Status |
|-------|--------|
| Central PostgreSQL VPS provisioned (OVH) | **VERIFIED** (owner audit) |
| PostgreSQL 18.6 installed, cluster online, localhost-only listen | **VERIFIED** (owner audit) |
| OS prep (updates, NTP, swap, timezone) | **VERIFIED** (owner audit) |
| Remote application connectivity | **NOT CONFIGURED** — intentional |
| Any workload database migrated to Central PG | **NOT CONFIRMED** (none listed as complete) |
| VividWorks still on Supabase / app-local Postgres | **CURRENT ARCHITECTURE** (repo audits; see §5) |

**Bottom line:** The Central PostgreSQL Server is a **ready but isolated** database host. It is **not** yet part of the live application data path. Treat all Supabase- and Coolify-local-Postgres-dependent services as **unchanged** until a separate approved connectivity and migration plan is executed and evidenced.

---

## 2. Verified infrastructure facts (Central PostgreSQL VPS)

These items are **current facts** as reported in the owner baseline. They are **not** live guarantees from this repository audit (no agent SSH re-check in this run).

### 2.1 Server identity

| Attribute | Value |
|-----------|--------|
| Provider | OVHcloud |
| Hostname | `vps-7e8bbcdf` |
| IPv4 | `139.99.107.238` |
| OS | Ubuntu 26.04 LTS |
| CPU | 4 vCPU |
| RAM | 8 GB |
| Storage | 75 GB NVMe (KVM) |

### 2.2 Role in estate (factual designation)

| Fact | Detail |
|------|--------|
| Designated role | **Central PostgreSQL Database Server** for approved migrations away from Supabase |
| **Not** this host | Monalisa/Coolify VPS, n8n VPS, FREE hosting VPS, OVH KS-3 dedicated server |
| Coolify local DB | **Excluded** from Central PG migration scope (per owner rule) |

### 2.3 PostgreSQL installation

| Attribute | Value |
|-----------|--------|
| Version | PostgreSQL **18.6** |
| Cluster | `18/main` |
| Port | `5432` |
| Data directory | `/var/lib/postgresql/18/main` |
| Config directory | `/etc/postgresql/18/main/` |
| Service | **Active** |
| Cluster | **Online** |
| DB timezone | `Asia/Kuala_Lumpur` |

### 2.4 Memory / connection tuning (observed at audit)

| Setting | Value |
|---------|--------|
| `shared_buffers` | 2 GB |
| `effective_cache_size` | 5 GB |
| `work_mem` | 8 MB |
| `maintenance_work_mem` | 512 MB |
| `max_connections` | 100 |
| `checkpoint_completion_target` | 0.9 |
| `wal_buffers` | auto/default |
| `random_page_cost` | 4 (unchanged) |

### 2.5 Operating system preparation

| Item | Status |
|------|--------|
| System packages updated | **Done** |
| Kernel update + reboot | **Done** |
| Timezone + NTP | **Configured / synchronized** |
| Swap | 2 GB file, persistent; **0 usage** at last health check |

### 2.6 Resource snapshot (observed, not live)

| Resource | Approximate value at audit |
|----------|----------------------------|
| Available RAM | ~7.1 GiB |
| Swap used | 0 |
| OS root volume | ~72 GB | <!-- pragma: allowlist secret -->
| Disk used | ~4.6 GB |
| Disk free | ~68 GB |

### 2.7 Network and exposure (critical fact)

| Fact | Status |
|------|--------|
| PostgreSQL listen | **`127.0.0.1:5432` only** at installation audit |
| Remote app connectivity | **NOT configured or verified** |
| Port 5432 / firewall / `listen_addresses` / auth | **Unchanged since audit** — no remote path |

---

## 3. Operational constraints (must not violate without separate approval)

Until a dedicated **remote connectivity and migration** plan is approved and recorded:

**Do not:**

- Change `listen_addresses`
- Open port `5432` to the network
- Modify firewall rules for PostgreSQL
- Change PostgreSQL authentication configuration
- Create databases or roles/users for applications
- Change PostgreSQL settings or restart/reconfigure the cluster

Any future remote access pattern (VPN, SSH tunnel, allowlisted app hosts, PgBouncer, TLS, etc.) is **planned work**, not current fact.

---

## 4. Planned architecture (intent, not deployed)

| Plan element | Intent | Current state |
|--------------|--------|---------------|
| Central PG as Supabase successor | Approved **destination** for listed migrations | **No application attached** |
| Consolidated Postgres for VividWorks ecosystem | Reduce Supabase dependency for Laravel, marketing optional PG, n8n data stores | **Not wired** |
| Connectivity model | TBD — must be planned per app host (VM100, Coolify, n8n VPS, etc.) | **NOT CONFIRMED** |
| Backup / PITR / monitoring for Central PG | Expected before production cutover | **NOT RECORDED** in this baseline |
| RLS / multi-tenant policy on Central PG | May follow Laravel-only access patterns per `FOUNDATION-IDENTITY` docs | **NOT APPLICABLE** until migrate |

```text
┌─────────────────────────────────────────────────────────────────────┐
│  PLANNED (not live): Central PostgreSQL — vps-7e8bbcdf               │
│  139.99.107.238 — PG 18.6 — localhost:5432 only                     │
│  (future: approved clients only — connectivity TBD)                 │
└───────────────────────────────▲─────────────────────────────────────┘
                                │ migration + network plan (NOT DONE)
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
        ▼                       ▼                       ▼
  VividWorks Laravel      VividWorks marketing    VividAI / n8n
  (Supabase today)        (file or optional PG)   (Supabase / PG TBD)
```

---

## 5. Migration status — not yet confirmed complete

Per owner **Migration Planning Rule**, the following are **NOT** confirmed migrated to Central PostgreSQL:

| Workload | Current documented backend (VividWorks repo / audits) | Migrated to Central PG? |
|----------|-----------------------------------------------------------|-------------------------|
| **VividWorks** Laravel (prod `api.vividworks.my`) | Supabase PostgreSQL (F1 + identity staging on Supabase staging) | **NOT CONFIRMED** |
| **VividWorks** Laravel staging | Supabase (I1 migrations on staging — A4.63) | **NOT CONFIRMED** |
| **VividWorks** marketing inquiries | File (`data/inquiries.json`) or optional `DATABASE_URL` on marketing VPS — **not** Central PG | **NOT CONFIRMED** |
| **VividAI** | Outside this repo; Supabase dependency assumed until separate audit | **NOT CONFIRMED** |
| **n8n** workflows / agents using Supabase | `n8n.vividai.my`; Supabase nodes per operations docs | **NOT CONFIRMED** |
| Other VividWorks-adjacent services on Supabase | Various | **NOT CONFIRMED** |
| **Coolify** embedded/local Postgres | Stays local — **excluded** | **N/A (excluded)** |
| **Khairul Fresh Accounting** | Firebase (temporary) | **N/A (out of scope)** |

**Repository cross-reference (read-only):**

- `docs/PRODUCTION-READINESS-AUDIT-2026-11-30.md` — production API + **Supabase production** for F1; identity tables not prod-verified.
- `docs/operations/HOST-LOCATION-CHECK-vividworks.md` — API on VM100 / Coolify staging; **no** Central PG host.
- `README.md` — marketing and Laravel still document **generic PostgreSQL / Supabase**, not `139.99.107.238`.

**Conclusion:** Central PostgreSQL is **infrastructure-ready**; VividWorks application tier remains **Supabase-centric** in documented production/staging architecture until migration artifacts exist (dump/restore, `DATABASE_URL` cutover, DNS/firewall records, A4.x-style ops report).

---

## 6. Distinction matrix (use in future audits)

| Category | Question | Central PG (Dec 2026) |
|----------|----------|-------------------------|
| **Fact** | Does the server exist with PG 18 online? | **Yes** (owner-verified) |
| **Fact** | Can apps connect from the internet today? | **No** (localhost bind; no remote config) |
| **Plan** | Should Supabase workloads move here? | **Yes** (owner intent) |
| **Plan** | How will apps reach the DB? | **Unspecified** |
| **Incomplete** | VividWorks prod DB on Central PG? | **No evidence** |
| **Incomplete** | Backups, replication, alerting on Central PG? | **No evidence in baseline** |
| **Excluded** | Coolify local DB | **Do not migrate to Central PG** |

---

## 7. Suggested evidence for “migration complete” (future gates)

When a workload is claimed migrated, a separate ops report should include at minimum:

1. Connectivity model (tunnel, private network, or allowlist) matching approved security review  
2. Role/database created with least privilege (not part of current baseline)  
3. Schema version / migration revision aligned with Laravel `database/migrations` or app equivalent  
4. Logical backup before cutover + restore drill on Central PG  
5. Application `DATABASE_URL` (or secret store) change record on the **app host**, not on this VPS alone  
6. Rollback path documented (revert env to Supabase or prior PG)

Until those exist, list the workload under **§5 Not confirmed**.

---

## 8. Document control

| Version | Date | Change |
|---------|------|--------|
| 1.0 | 2026-12-03 | Initial baseline from owner-verified Central PostgreSQL installation audit |

**Next live re-audit (optional):** SSH read-only checks on `vps-7e8bbcdf` for `ss -lntp`, `pg_lsclusters`, and disk/RAM — only when owner approves agent or operator access; **must not** alter settings listed in §3.