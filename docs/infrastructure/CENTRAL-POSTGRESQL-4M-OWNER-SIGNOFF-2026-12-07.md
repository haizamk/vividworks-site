# Central PG — 4M owner sign-off record

**Tarikh:** 7 December 2026 (Asia/Kuala_Lumpur)  
**Owner:** Khairul Haizam  
**Repo:** `main` @ PR **#29** merged (`e696904` chain)

---

## Recorded decisions

| ID | Keputusan | Status |
|----|-----------|--------|
| **A** | **7 hari 4M mencukupi** untuk tujuan sign-off minimum (tiada lanjutan wajib 14–30 hari) | **Diluluskan** (owner, 7 Dis 2026) |
| **B** | Parity akhir vs Supabase | **Diterima** kiraan stabil Central PG (prod **5/1**, staging **12/50**) sepanjang window — tiada re-compare Supabase diminta |
| **C** | Rollback drill | **Difahami** — script + `.env.supabase-backup-*` kekal; tiada rollback dilaksana |
| **D** | Staging cutover **4N** | **Disahkan** — staging pada Central PG; projek Supabase staging kekal rollback |
| **E** | Decommission Supabase | **Tidak dijalankan** — owner 7 Dec 2026: projek Supabase **kekal**; tiada pause; agent **putus** hubungan operasi ([post-4M ops](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md)) |

---

## Effect

- Production **terus** pada Central PostgreSQL.
- Projek Supabase prod/staging **kekal aktif**; backup `.env` **jangan** dibuang.
- Fasa seterusnya: **A6 Production I1** — [gate checklist](../foundation-identity/I1-A6-PRODUCTION-GATE-CHECKLIST-2026-12-07.md); baseline ops [post-4M](./CENTRAL-POSTGRESQL-POST-4M-OPS-2026-12-07.md).

---

## Ops follow-up (same day)

- Hub **restic restore drill** passed (staging snapshot → temp DB **12/50** counts). See [decommission planning](./SUPABASE-DECOMMISSION-PLANNING-2026-12-07.md) gate #2.

---

## References

- [4M sign-off review worksheet](./CENTRAL-POSTGRESQL-4M-SIGNOFF-REVIEW-2026-12-07.md)
- [Parallel window §5](./CENTRAL-POSTGRESQL-PRODUCTION-PARALLEL-WINDOW-2026-12-04.md)
- [Monitoring log](./CENTRAL-POSTGRESQL-PRODUCTION-MONITORING-LOG.md)