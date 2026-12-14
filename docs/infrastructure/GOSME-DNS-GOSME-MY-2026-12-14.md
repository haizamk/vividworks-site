# DNS — `gosme.my` (apex SaaS + Worker zone)

**Date (UTC):** 2026-12-14  
**Checker:** Cursor Cloud Agent (public resolvers + VPS app deploy)

---

## Delegation

| Role | Value |
|------|--------|
| **Registrar** | [Spaceship](https://www.spaceship.com/) — domain `gosme.my` registered there (owner, 2026-12-14) |
| **Authoritative DNS** | Cloudflare — NS `joan.ns.cloudflare.com`, `tim.ns.cloudflare.com` (set at registrar → Cloudflare nameservers) |
| **DNS edits** | Cloudflare dashboard for zone `gosme.my` (apex A, `www`, Worker routes, etc.). Spaceship only if changing NS or registrar locks |

**Ops note:** Registration lives at Spaceship; day-to-day records for CTAs and `*.gosme.my` are managed in **Cloudflare**, not Spaceship DNS, while those NS remain delegated to Cloudflare.

---

## Apex `gosme.my` (SaaS SPA on Coolify VPS)

| Check (2026-12-14 initial) | Result |
|---------------------------|--------|
| `dig @8.8.8.8 gosme.my A` | **No A answers** (SOA only) |
| `dig @1.1.1.1 gosme.my A` | **No A answers** |
| Agent `curl https://gosme.my/` | **Could not resolve host** (no local A) |
| VPS Traefik + container `gosme-saas-prod-site` | **OK** — `http://51.79.159.241/` with `Host: gosme.my` → **302**; TLS with `--resolve gosme.my:443:51.79.159.241` → **200** `/register` |

| Check (2026-12-14 ~12:10 UTC, post steps 3–4) | Result |
|-----------------------------------------------|--------|
| `dig +short gosme.my A` (agent + VPS) | **Still empty** — apex not published |
| `dig +short www.gosme.my A` | `104.21.26.7`, `172.67.135.27` (Cloudflare proxy) |
| `curl https://gosme.my/register` (agent + VPS) | **Could not resolve host** |

| Check (2026-12-14 ~12:17 UTC, owner: apex DNS updated) | Result |
|--------------------------------------------------------|--------|
| `dig @1.1.1.1 +tcp gosme.my A` | **ANSWER: 0** (SOA only — record not visible yet on public resolvers) |
| `dig +short gosme.my A` (VPS) | **Empty** |
| `curl https://gosme.my/register` | **Could not resolve host** (expected until A propagates) |
| Origin (bypass DNS) | `curl -k --resolve gosme.my:443:51.79.159.241 https://gosme.my/register` → **HTTP 200** (Traefik + `gosme-saas-prod-site` OK) |

**Owner note (2026-12-14):** Apex record added per Spaceship/Cloudflare ops. Re-run [Re-verify](#re-verify-after-dns-change) in a few minutes; proxied apex should return Cloudflare anycast IPs, DNS-only apex should return `51.79.159.241`.

**Recorded posture:** SaaS container and Traefik rule **`Host(gosme.my)`** are **LIVE** on `51.79.159.241`. **`www`** resolves via Cloudflare; **apex `@` still has no public A/AAAA** → browsers hitting `https://gosme.my` (marketing CTAs) cannot resolve until Cloudflare has an apex record pointing at origin `51.79.159.241` (proxied or DNS-only).

### Recommended Cloudflare record (owner / DNS ops)

| Name | Type | Content | Proxy | Purpose |
|------|------|---------|-------|---------|
| `@` (apex) | **A** | `51.79.159.241` | Proxied (orange) or DNS-only | GOSME SaaS SPA (same VPS as Coolify / marketing) |

**Note:** Customer sites use **Worker** + `*.gosme.my` (and `demo-*` staging browse). Apex is **separate** from the Worker wildcard — confirm in Cloudflare that apex is not overridden by a broken CNAME or missing record.

---

## Wildcard / customer delivery (reference)

| Pattern | Role | Status (repo ops) |
|---------|------|-------------------|
| `{slug}.gosme.my` | Production customer sites | Worker + R2/KV — **LIVE** per GOSME post-PR83 |
| `demo-{slug}.gosme.my` | Staging browse | **GOSME-STAGING-BROWSE** |

---

## Re-verify after DNS change

```bash
dig +short gosme.my A
curl -fsS -o /dev/null -w '%{http_code}\n' https://gosme.my/register
```

---

## Cross-references

- `docs/operations/GOSME-CTA-GOSME-DEPLOY-RUNBOOK-2026-12-14.md` §3
- `GOVERNANCE/OWNER-DECISION-CUSTOMER-DOMAIN-GOSME-2026-12-10.md`