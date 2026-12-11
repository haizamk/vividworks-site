# `gosme.my` — Spaceship registrar + Cloudflare DNS (phased)

**Date (UTC):** 2026-12-11  
**Owner decision:** Keep domain registered at **Spaceship**; use **Cloudflare** for DNS, proxy/TLS, and (later) **Workers + R2** for customer static sites.  
**Do not** transfer domain ownership to Cloudflare unless you explicitly choose transfer later.

## Where VividWorks is today (repo truth, Dec 2026)

| Capability | Status |
|------------|--------|
| Immutable publish (`site_releases`) | **Done** — PUB-IMMUTABLE-1 |
| Slug + subdomain (`site_publications`, `*.parent_host`) | **Done** — HOST-SUBDOMAIN-1 |
| Rollback / unpublish / release list | **Done** — PUB-ROLLBACK-1 on staging API |
| Staging publish parent host | **`gosme.my`** (`config/site-publishing.php`, `APP_ENV=staging`) |
| **R2 + Worker** delivery | **Not built** — target architecture below |
| Edge for `*.gosme.my` today | **Pending** — Cloudflare zone + NS, then origin or Worker |

Publish **control plane** stays **Laravel** (`POST …/publish`, rollback APIs). Delivery **plane** moves in two phases:

```text
Phase A (pilot):  Browser → Cloudflare (proxied *.gosme.my) → VPS Traefik → Laravel static files
Phase B (scale):  Browser → Cloudflare Worker route → R2 objects (Laravel still authorizes + publishes)
```

---

## Phase 0 — Inventory before touching nameservers

**Empty domain (gosme.my, Dec 2026):** no MX/website to preserve — skip detailed inventory; proceed to Phase 2 nameserver cutover after zone exists in Cloudflare.

On **Spaceship → gosme.my → DNS**, export or screenshot **every** record (when not empty):

- **A / AAAA / CNAME** (website, apex, www)
- **MX** (mail)
- **TXT** (SPF, DKIM, DMARC, verification)
- **SRV** / other

Recreate the **same** records in Cloudflare **before** switching nameservers. Skipping MX/TXT is the most common way to break email.

If `gosme.my` has **no** production mail or site yet, note that explicitly in your ops log (lower risk).

---

## Phase 1 — Add `gosme.my` in Cloudflare (no transfer)

**Prerequisite:** Cloudflare account (this environment: **Soyahosting** account).

**2026-12-11:** Zone **`gosme.my`** created via API — status **pending** until Spaceship nameservers update.

| Field | Value |
|-------|--------|
| Zone ID | `f9398de8615fb996429ce98c96a91e49` |
| Cloudflare NS | `joan.ns.cloudflare.com`, `tim.ns.cloudflare.com` |
| Previous Spaceship NS | `launch1.spaceship.net`, `launch2.spaceship.net` |
| Phase A DNS | `A` `*` → `51.79.159.241` **Proxied** (pre-created) |

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Add a site** / **Onboard a domain**.
2. Enter **`gosme.my`**.
3. Choose **Full setup** (Cloudflare nameservers at registrar).
4. Plan: **Free** is enough for DNS + proxied wildcard pilot (Workers/R2 billing separate when enabled).
5. Review **imported/scanned** records; add missing MX/TXT from Phase 0.
6. Copy the **two assigned nameservers** (e.g. `ada.ns.cloudflare.com`, `bob.ns.cloudflare.com` — yours will differ).

---

## Phase 2 — Point Spaceship to Cloudflare nameservers

1. [Spaceship](https://www.spaceship.com/) → **Domain list** → **gosme.my**.
2. **Advanced DNS** → **Nameservers** → **Change** → **Custom nameservers**.
3. Paste Cloudflare’s two nameservers → save.
4. Wait for status **Active** in Cloudflare (often minutes–48h). Spaceship doc: custom nameservers.

**SSL/TLS (Cloudflare zone):** for Phase A, **Full (strict)** once origin presents a valid cert (Cloudflare origin cert on VPS or Let’s Encrypt via Traefik).

---

## Phase A — Pilot DNS (Laravel origin on VPS)

Use this **until** Worker + R2 publish pipeline exists.

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| **A** | `*` | **51.79.159.241** (Coolify staging VPS) | **Proxied** (orange cloud) |
| **A** or **CNAME** | `@` | apex marketing if needed | Per product choice |

**Origin (Coolify):**

- Traefik router: `HostRegexp(\`^[a-z0-9-]+\\.gosme\\.my$\`)` → `vividworks-laravel-staging-api` container `:80`.
- Container: `SITE_PUBLISH_PARENT_HOST=gosme.my` (see `GOSME-PUBLISH-DNS-SPACESHIP-2026-12-11.md`).

**Acceptance:**

```bash
curl -sS -o /dev/null -w "%{http_code}\n" "https://spae2e-demo.gosme.my/"
```

API already returns `site_url` `https://{slug}.gosme.my/` after publish.

**Do not** use `192.0.2.1` for Phase A — that placeholder is for **Worker-only** routing in Phase B.

---

## Phase B — Target: wildcard Worker + R2

Design + Worker scaffold: **`PUB-R2-WORKER-1-DESIGN-2026-12-11.md`**, code `workers/gosme-site-delivery/`.

When R2 buckets and a publish Worker exist:

| Type | Name | Content | Proxy |
|------|------|---------|-------|
| **A** | `*` | **192.0.2.1** (reserved; traffic handled by Worker) | **Proxied** |
| Worker route | — | `*.gosme.my/*` | bound Worker script |

Worker responsibilities (design):

1. Parse `slug` from `Host` (`kedaiabc.gosme.my` → `kedaiabc`).
2. Resolve active release (KV/D1/API cache — **not** defined in MVP).
3. `GET` object from R2 prefix for that release; return HTML/CSS with correct `Content-Type`.

Laravel continues to: render SiteSpec, write immutable release artifacts, update `site_publications`, and (later) **push** objects to R2 on publish.

**Gate:** Do **not** switch Phase B DNS until Worker deploy + Laravel→R2 upload + staging acceptance are documented and passed.

---

## Checklist summary

| Step | Owner | Done? |
|------|-------|-------|
| DNS inventory at Spaceship | Khairul | ☐ |
| Add zone `gosme.my` in Cloudflare | Khairul | ☐ |
| Recreate MX/TXT/other in Cloudflare | Khairul | ☐ |
| Custom NS at Spaceship → Cloudflare | Khairul | ☐ |
| Zone **Active** in Cloudflare | — | **Done** (2026-12-11) |
| Phase A: `*` → VPS proxied | Khairul / agent | **Done** (CF DNS) |
| Spaceship NS → Cloudflare | Khairul | **Done** — NS `joan` / `tim`, Spaceship cutover complete |
| Traefik `*.gosme.my` on staging API | ops | **Done** — Traefik v3 rule `HostRegexp(\`^[a-z0-9-]+\\.gosme\\.my$\`)` → current staging API container on `coolify`. Update backend after Coolify recreate if the container name changes. |
| Staging API persistent `storage/app/private` | ops | **Done** (2026-12-11) — see **`GOSME-STAGING-API-PERSISTENT-STORAGE-2026-12-11.md`** |
| Staging HTTPS smoke `https://{slug}.gosme.my/` | ops | **Done** (2026-12-11) — `https://spae2e-demo.gosme.my/` → **200** HTML via Cloudflare Phase A |
| Phase B: Worker + R2 + `192.0.2.1` | ops | **Done** (2026-12-11) — see **`GOSME-PHASE-B-CUTOVER-2026-12-11.md`** |
| Prod/staging domain separation | ops | **In progress** (2026-12-11) — production `*.gosme.my` Worker; staging `staging.gosme.my` — **`GOSME-DOMAIN-SEPARATION-MIGRATION-AUDIT-2026-12-11.md`** |

---

## Related docs

- `GOSME-PUBLISH-DNS-SPACESHIP-2026-12-11.md` — Laravel host + Coolify
- `HOST-SUBDOMAIN-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- `PUB-ROLLBACK-1-IMPLEMENTATION-REPORT-2026-12-11.md`
- `OPS-PILOT-1-PLAN-1-READINESS-2026-12-11.md`