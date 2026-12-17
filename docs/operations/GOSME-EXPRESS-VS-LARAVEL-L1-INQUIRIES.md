# GOSME — Express marketing L1 vs Laravel L1

| Stack | Host (typical) | `GET /api/inquiries` data source |
|-------|----------------|----------------------------------|
| **Express** (`server/index.js`) | `preview.vividworks.my`, local `:8787` | Marketing preview **file or container** store — not Central PG hub |
| **Laravel API** | `api-staging.vividworks.my`, vm100 `/api/*` | **Authoritative** hub inquiries when `DATABASE_URL` points to central DB |

**Engineering rule:** Operator and migration tooling must target **Laravel** for production-like inquiry lists. Express L1 remains for legacy marketing preview coexistence only.

**Platform replacement:** `GET /api/platform/staff/inquiries` (Sanctum + RBAC).

**Local parity check (repo):** `bash scripts/gosme-inquiry-parity-local.sh`