# GOSME staging on `demo-{slug}.gosme.my` (no ACM)

**Date (UTC):** 2026-12-11  
**Context:** `*.staging.gosme.my` needs paid Advanced Certificate Manager. Staging uses a **`demo-` slug prefix** on the same zone and Universal SSL (`*.gosme.my`).

## Public URLs

| Environment | URL pattern | Example |
|-------------|-------------|---------|
| Staging | `https://demo-{slug}.gosme.my/` | `https://demo-spae2e-demo.gosme.my/` |
| Production | `https://{slug}.gosme.my/` | customer slug without `demo-` prefix |

**Reserved namespace:** slugs starting with `demo-` on `gosme.my` are for **staging only**.

## Laravel (staging API)

| Setting | Value |
|---------|--------|
| `SITE_PUBLISH_PARENT_HOST` | `gosme.my` |
| `SITE_PUBLISH_SLUG_PREFIX` | `demo-` (or default when `APP_ENV=staging`) |

Publish API accepts slug `spae2e-demo`; stored/served as `demo-spae2e-demo` when prefix config is active.

## Cloudflare edge

Cloudflare **does not** allow route patterns like `demo-*.gosme.my/*` (error 10022).  

**Single production Worker** `gosme-site-delivery-production` on `*.gosme.my/*` routes by slug:

- `demo-*` → staging R2 + staging KV bindings  
- otherwise → production R2 + production KV bindings  

Header: `X-Vividworks-Delivery-Env: staging|production`

Legacy `gosme-site-delivery-staging` script may remain without a zone route.

## KV key

`pub:gosme.my:demo-spae2e-demo` in staging namespace `00c24917…`.