# MKT-04 — Tahap F (produk & env build)

**Tarikh:** 29 November 2026  
**Pelaksana:** Cursor Cloud Agent

---

## 1. VITE build (production image)

| Pembolehubah | Production | Catatan |
|--------------|------------|---------|
| `VITE_SITE_URL` | `https://vividworks.my` | GHA + default apex routing dalam deploy script |
| `VITE_CONTACT_EMAIL` | `support@vividworks.my` | GitHub secret `MARKETING_VITE_CONTACT_EMAIL`; atau `production-build.env` pada VPS |
| `VITE_SAAS_*` | Kosong | CTA kekal `/akan-datang` sehingga URL SaaS disahkan |

**Pelaksanaan:** `Dockerfile` ARG/ENV, `vividworks-prod-deploy.sh` (`append_vite_docker_build_args`), contoh `deploy/production/production-build.env.example`.

---

## 2. Runtime API (Postgres / admin)

| Pembolehubah | Status |
|--------------|--------|
| `DATABASE_URL` | **Tidak diperlukan** minimum go-live — storan file + volume |
| `ADMIN_TOKEN` | **Opsional** — `GET /api/inquiries` tidak dihidupkan tanpa token |

Skrip deploy menghantar `-e` hanya jika set (fail VPS atau env GHA).

---

## 3. Navbar (MKT-03A — keputusan)

| Aspek | Keputusan |
|-------|-----------|
| Frontpage vs halaman dalam | **Kekal dual** — frontpage one-page (`/#harga`, dll.); halaman dalaman guna `Header` + laluan penuh |
| Parity minimum | Tambah **Hubungi** → `/contact` pada `frontNav` supaya halaman hubungi boleh dicapai dari navbar utama |

Bukan penyatuan penuh label/href antara `frontNav` dan `navigation`.

---

## 4. Release Tahap F

| Item | Nilai |
|------|--------|
| Tag | `marketing-prod/v2026.11.29.1` → SHA `5f8fa7b` |
| Deploy GHA | [46266841058](https://github.com/haizamk/vividworks-site/actions/runs/46266841058) **success** |

**Secret disyorkan (GitHub / VPS):** `MARKETING_VITE_CONTACT_EMAIL` apabila e-mel rasmi disahkan.