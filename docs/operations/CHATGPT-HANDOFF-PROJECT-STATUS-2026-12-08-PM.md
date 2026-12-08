# Handoff ChatGPT (Guru) — status projek petang 8 Dec 2026

**Tarikh:** 8 December 2026 (MYT)  
**Repo:** `khairul-haizam/vividworks-site` `main` @ **`53c1b9e`**  
**Guna:** salin **Konteks** + **Soalan** ke ChatGPT; rujuk `docs/foundation-identity/I2-PRODUCTION-EXECUTION-2026-12-08.md`, `I3-STAGING-DEPLOY-ACCEPTANCE-2026-12-08.md`.

---

## Konteks (paste ke ChatGPT)

```text
Projek: VividWorks — canonical khairul-haizam/vividworks-site (mirror haizamk/vividworks-site).
DB: Central PostgreSQL (hub). Supabase disengaged; .env rollback files kept on vm100/Coolify.

=== KEJAYAAN (8 Dec) ===

I2 (SaaS onboarding):
- main: tenant, membership, subscription, projects (PR #40+)
- Staging: Coolify cuasxybecmgbxocno5unto0x → haizamk/vividworks-site main + Dockerfile.laravel (tiada lagi stitch sync wajib)
- Staging D1–D7 + concurrency onboarding PASS
- PRODUCTION G5 dilaksana: hub dump pre-i2-g6-20261208T051917Z.dump; vm100 migrate 8→12; POST /api/onboarding live; deploy kod c1679af (I2 sahaja)

I3 (F1 invoke gate):
- Kod di main: design-generations → auth:sanctum + verified + ProjectAuthorizer (PR #44)
- Staging B1–B6 HTTP PASS (run 20261208T043636Z); image 774e68a
- bootstrap: redirectGuestsTo null → anon 401 tanpa Accept (774e68a)

Infra/docs:
- PR #43 Dockerfile.laravel + docker/
- PR #46 I3 prod gate checklist + alignment docs (merged)
- Skrip: docs/infrastructure/scripts/i3-staging-b1-b6-acceptance.sh

I1 prod: masih closed (A6); health 200.

=== KEGAGALAN / GAP / RISIKO ===

1) Prod API kod = c1679af; main = 53c1b9e (ada I3 + doc + bootstrap fix) — F1 prod masih AWAM (422 anon), I3 belum di vm100 (sengaja ikut gate).

2) I2 prod: tiada HTTP D1–D7 manual pada api.vividworks.my (hanya health + route list + migrate count).

3) Origin agent token tidak boleh origin pr merge — merge via git push main; PR UI kadang “Merge Blocked / nothing to merge” — perlu Close manual.

4) Ujian awal staging tanpa Accept: HTTP 500; satu invoke unverified mungkin tinggal baris test di staging DB.

5) Banyak PR docs lama masih open (#39, #38, …); branch marketing-prod-g8 stale vs main.

6) G4 (Restic attestation hari ini) tidak diulang dalam sesi G5.

7) Jika n8n/workflow panggil design-generations tanpa Bearer — akan rosak selepas I3 prod.

=== HAD MERENTASI ===

- Tiada prod I3 tanpa G5 I3 berasingan
- Tiada marketing SaaS CTA
- Tiada vm100 rollback DB tanpa owner
- Tiada buang .env.supabase-backup

Khairul minta Guru: semak kejayaan/kegagalan, prioriti 1–2 minggu, dan sama ada I3 prod segera selepas I2 atau tunggu ujian I2 prod.
```

---

## Soalan untuk Guru

1. **I3 prod timing:** Selepas I2 prod (12 migrations), adakah **wajib** deploy I3 ke vm100 dalam window sama, atau **tunggu** E2E I2 prod (register→onboard→project) dulu?

2. **Drift kod vm100:** Deploy I2 guna `c1679af` bukan `main` terkini — betul ke untuk gate, atau patut `main` @ tag `api-prod/v*` dengan feature flag?

3. **n8n / W2:** Checklist apa sebelum I3 prod supaya callback/invoke tidak putus?

4. **Kebersihan repo:** Tutup PR docs stale vs rebase — prioriti mana?

5. **Risiko tertinggi** yang masih belum ditangani selepas hari ini?

---

## Jawapan yang kami harapkan

- Urutan bernombor (max 6 langkah) untuk **minggu ini**
- Satu keputusan eksplisit: **I3 prod sekarang / nanti / bundled dengan apa**
- Red flags jika ada yang kami silap faham tentang I2 prod state