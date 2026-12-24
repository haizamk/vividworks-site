# GOSME D2 — MODULE 2E: REFERENTIAL INTEGRITY REPORT

- **Tarikh:** 24 Disember 2026 (MYT / `UTC+8`)
- **Branch:** `redesign/gosme-dashboard-d2`
- **Baseline Commit:** `d52e6ad`
- **Status Komponen:** **`AUDIT & ISOLATED PG17 PROOF COMPLETE — NO MIGRATION CREATED OR RUN`**

---

## 1. Inventori Foreign Key (`vividworks_2e_clone` / PG17 Staging Dump)

`confdeltype`: `c` = `CASCADE`, `n` = `SET NULL`, `r` = `RESTRICT`.

| Constraint | Child Table | Column | Parent Table | `confdeltype` | Risiko KV Yatim |
|---|---|---|---|---|---|
| `site_publications_tenant_id_foreign` | `site_publications` | `tenant_id` | `tenants` | **`c` (CASCADE)** | **TINGGI** (raw SQL memintas hook) |
| `site_publications_created_by_user_id_foreign` | `site_publications` | `created_by_user_id` | `users` | **`c` (CASCADE)** | **TINGGI** (raw SQL memintas hook) |
| `site_publications_active_release_id_foreign` | `site_publications` | `active_release_id` | `site_releases` | `n` (SET NULL) | Rendah (dikekalkan NULL) |
| `site_releases_tenant_id_foreign` | `site_releases` | `tenant_id` | `tenants` | **`c` (CASCADE)** | Sederhana (boleh memadam rekod release) |
| `site_releases_created_by_user_id_foreign` | `site_releases` | `created_by_user_id` | `users` | **`c` (CASCADE)** | Sederhana |
| `projects_tenant_id_foreign` | `projects` | `tenant_id` | `tenants` | **`c` (CASCADE)** | Sederhana (melalui Eloquent sudah ada hook) |
| `projects_created_by_user_id_foreign` | `projects` | `created_by_user_id` | `users` | `n` (SET NULL) | Rendah |
| `platform_staff_user_id_foreign` | `platform_staff` | `user_id` | `users` | `r` (RESTRICT) | Selamat (corak rujukan sedia ada) |
| `platform_audit_events_actor_user_id_foreign` | `platform_audit_events` | `actor_user_id` | `users` | `r` (RESTRICT) | Selamat |

*(Nota: `project_profiles`, `subscriptions`, `tenant_memberships`, `billing_checkout_sessions`, dan `billing_recurring_consents` turut menggunakan `c` CASCADE.)*

---

## 2. Bukti Ujian `ON DELETE RESTRICT` Pada Isolated PG17 Clone (`d2-2e-pg`)

Dalam transaksi `BEGIN; ... ROLLBACK;` pada klon terasing PG17 (DB live tidak disentuh, tiada migration dicipta):

```text
NOTICE:  RESTRICT_TENANT_BLOCKED=YES SQLSTATE=23503
NOTICE:  RESTRICT_USER_BLOCKED=YES SQLSTATE=23503
DELETE 1   -- site_publications dipadam dahulu
DELETE 1   -- tenants kini berjaya dipadam
DELETE 1   -- users kini berjaya dipadam
ROLLBACK
```

- **Pembersihan:** `d2-2e-pg`, `d2-2e-net`, dan `/tmp/d2-2e-verify` telah dipadam (`CLEANUP_2E_OK=YES`, `LEFTOVER=NONE`).

---

## 3. Cadangan Migration (BELUM DICIPTA / BELUM DILAKSANAKAN)

```sql
-- UP (hanya selepas kelulusan pemilik berasingan)
ALTER TABLE site_publications
  DROP CONSTRAINT site_publications_tenant_id_foreign,
  ADD CONSTRAINT site_publications_tenant_id_foreign
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE RESTRICT;

ALTER TABLE site_publications
  DROP CONSTRAINT site_publications_created_by_user_id_foreign,
  ADD CONSTRAINT site_publications_created_by_user_id_foreign
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT;

-- DOWN (rollback)
ALTER TABLE site_publications
  DROP CONSTRAINT site_publications_tenant_id_foreign,
  ADD CONSTRAINT site_publications_tenant_id_foreign
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE;

ALTER TABLE site_publications
  DROP CONSTRAINT site_publications_created_by_user_id_foreign,
  ADD CONSTRAINT site_publications_created_by_user_id_foreign
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE;
```

### Kesan Operasi Jika Diluluskan
- **Aliran normal Eloquent (`Tenant::delete()` / `Project::delete()`):** Hook `deleting` telah memanggil `SitePublishKvIndex::removeIfEnabled()`, tetapi DB akan menyekat pemadaman `Tenant`/`User` sehingga baris `site_publications` dibuang dahulu secara eksplisit (sama seperti `platform_staff` dan `platform_audit_events`).
- **Pemadaman Raw SQL:** Disekat serta-merta dengan `SQLSTATE 23503`, menghalang kunci KV yatim secara struktur.
- **Tindakan diperlukan sebelum migration produksi:** Kemas kini mana-mana aliran admin/reset untuk memanggil `unpublish()` dan memadam `site_publications` sebelum `tenants`/`users`, serta sahkan semula dalam persekitaran staging.
