# Handoff Google Antigravity — redesign UI/UX VividWorks / GOSME

**Tarikh:** 19 December 2026 (MYT)  
**Owner:** Khairul (haizamk)  
**Repo:** Origin `khairul-haizam/vividworks-site` · mirror GitHub `haizamk/vividworks-site`  
**`main` rujukan:** sahkan `git rev-parse HEAD` sebelum mula (handoff ditulis berhampiran `65dac74`)  
**Audiens:** **Google Antigravity** App (agen + editor) — implement redesign **dalam kod** + token design system, bukan Figma sahaja.

**Dokumen berkait:**  
`CHATGPT-HANDOFF-M3-PAYPAL-LIVE-PHASE3-2026-12-19.md` · `GOSME-CHATGPT-FULL-TECHNICAL-SPEC-2026-12-14.md` · `GOSME-OD-2-SAAS-HOST-2026-12-14.md` · `GOSME-OWNER-DECISIONS-2026-12-12.md`

---

## 1. Matlamat owner

| Item | Keputusan |
|------|-----------|
| **Tujuan** | Redesign **semua permukaan pelanggan & staff** (visual, UX, design system) sambil **kekalkan** route, API, dan aliran billing PayPal Live |
| **Implementasi** | Google Antigravity melengkapkan perubahan dalam monorepo ini (React + Tailwind) |
| **Jenama** | **GOSME** = produk SaaS (`gosme.my`); **VividWorks** = jenama induk / korporat (`vividworks.my`) |
| **Bahasa UI** | **Bahasa Melayu** utama untuk Studio & copy pelanggan; marketing boleh BM + sedikit EN jika konsisten |
| **Out of scope (tanpa kebenaran owner)** | Ubah Laravel billing API, PayPal plan/env prod, migrate DB prod, deploy production, GrapesJS editor penuh (OD-8) |

---

## 2. Ringkasan produk (konteks)

- **SaaS:** pembina laman web AI — daftar → wizard → generasi → publish ke `{slug}.gosme.my` (Worker + R2/KV).
- **Studio canonical:** `https://gosme.my` (OD-2).
- **Marketing:** `https://vividworks.my` — CTA ke gosme.
- **API:** `https://api.vividworks.my` (Laravel Docker vm100); staging `api-staging.vividworks.my`.
- **Billing:** M3 PayPal **Live** siap; halaman `/studio/langganan` — return/cancel ke gosme.my; aktivasi plan via webhook.
- **Platform staff SPA:** konsol operasi (tenants, billing catalog, inquiries) — hostname dalam `GOSME-M3-GROW-MONTHLY-RUNBOOK.md` § Production ACC hub.

---

## 3. Stack & struktur repo (untuk agen)

| Bahagian | Laluan | Nota |
|--------|--------|------|
| Marketing + Studio SPA (satu Vite app) | `src/` | Studio dalam `src/stitch/studio/` |
| Route map | `src/routes/AppRoutes.tsx` | Jangan buang path tanpa keputusan owner |
| Design tokens | `src/styles/index.css` (`@theme`) | Plus Jakarta Sans; `brand`, `navy`, `fp-*` |
| Komponen UI asas | `src/components/ui/` | Contoh: `Button.tsx` |
| Platform staff (app berasingan) | `platform-staff/` | `npm` scripts dalam folder itu |
| Laravel API | `laravel/` | **Jangan** redesign sebagai halaman web; hanya jika copy API berubah |
| SiteSpec / laman pelanggan | `packages/sitespec-renderer` | Template default laman terbit — fasa kemudian |

### Dev lokal (wajib sebelum PR)

```bash
npm ci
npm run dev          # http://127.0.0.1:4321
npm test
npm run lint && npm run typecheck && npm run build

cd platform-staff && npm ci && npm test && npm run build
```

Baca juga **`AGENTS.md`** di akar repositori (branch prefix, ujian, larangan DB prod).

---

## 4. Inventori skrin — Marketing + Studio (`src/`)

| Laluan | Fail utama | Nota UX |
|--------|------------|---------|
| `/` | `HomePage.tsx` | Landing GOSME/VividWorks |
| `/pricing` | `PricingPage.tsx` | Harga dari API/katalog |
| `/templates`, `/how-it-works`, `/faq` | `pages/*` | Marketing |
| `/contact`, `/privacy`, `/terms` | `pages/*` | |
| `/login`, `/register`, `/verify-email` | `pages/*` | CTA post-auth ke gosme flow |
| `/wizard` | `WizardPage.tsx` | Onboarding |
| `/studio` | `stitch/studio/DashboardPage.tsx` | Papan pemuka |
| `/studio/laman` | `SitesPage.tsx` | Senarai laman |
| `/studio/editor` | `EditorPage.tsx` | Editor (bukan Grapes penuh) |
| `/studio/preview` | `GenerationPreviewPage.tsx` | |
| `/studio/ai` | `AiPage.tsx` | |
| `/studio/analitik` | `AnalyticsPage.tsx` | |
| `/studio/whatsapp` | `WhatsAppPage.tsx` | |
| `/studio/langganan` | `BillingPage.tsx` | **PayPal Live** + plan Grow |
| `/studio/tetapan` | `SettingsPage.tsx` | |
| Shell nav | `stitch/studio/Shell.tsx` | Label BM nav |

**Nav Studio (semasa):** Papan Pemuka, Laman Web Saya, AI Generator, Editor visual, Analisis, WhatsApp, Langganan & Bil, Tetapan.

---

## 5. Inventori skrin — Platform staff (`platform-staff/`)

| Laluan | Komponen |
|--------|----------|
| `/login` | `LoginPage.tsx` |
| `/` | `OverviewPage.tsx` |
| `/staff` | `StaffPage.tsx` |
| `/users`, `/users/:userId` | `UsersPage.tsx` |
| `/tenants`, `/tenants/:tenantId` | `TenantsPage.tsx` |
| `/projects` | `ProjectsPage.tsx` |
| `/billing` | `BillingPage.tsx` (katalog operator) |
| `/payments` | `PaymentsPage.tsx` |
| `/audit` | `AuditPage.tsx` |
| `/inquiries`, `/inquiries/:inquiryId` | `InquiriesPage.tsx` |

Gaya staff boleh selari token GOSME atau subdomain “operasi” — **tetap** boleh guna komponen/tokens kongsi jika masuk akal.

---

## 6. Constraint reka bentuk & teknikal (wajib)

1. **Dua host:** perubahan Studio/auth/wizard mesti diuji pada konteks **`gosme.my`** deploy; marketing pada **`vividworks.my`** — dua script deploy (lihat §9).
2. **Auth SPA gosme:** Bearer token + **`localStorage`** (`src/lib/authSession.ts`) — jangan reka aliran yang memerlukan cookie Sanctum tanpa kerja backend.
3. **Billing:** kekalkan state PayPal return/cancel (`?paypal=return|cancel`); jangan hardcode harga dalam UI — guna API sedia ada.
4. **OD-8:** GrapesJS tidak menjadi peningkatan skop redesign; editor visual kekal “ringkas”.
5. **Aksesibiliti:** kontras, fokus, `prefers-reduced-motion` (lihat pola dalam `index.css`).
6. **Mobile-first:** Studio sering dibuka pada telefon.
7. **Secrets:** jangan commit `.env`, kunci SSH, atau token PayPal/API.
8. **DB prod / vm100:** jangan jalankan migrate atau patch `.env` production dari sesi redesign.

---

## 7. Fasa cadangan (Antigravity)

| Fasa | Hantaran |
|------|----------|
| **F1** | Token + tipografi + `Button`/input/card dalam `src/styles/index.css` + komponen UI |
| **F2** | Marketing (`src/pages/*`, layout) — satu bahasa jenama VividWorks → GOSME jelas |
| **F3** | Studio shell + halaman kritikal (dashboard, laman, langganan, wizard) |
| **F4** | Platform staff (`platform-staff/`) — jadual, empty state, billing |
| **F5** | QA: `npm test`, lint, typecheck, build; screenshot sebelum/ selepas |

**Branch git:** `cursor/antigravity-redesign-<fasa>-011b` — satu PR per fasa besar; jangan force-push `main`.

---

## 8. Arahan pemula untuk agen Antigravity (paste)

```text
You are redesigning the VividWorks/GOSME monorepo UI (React 19 + Vite + Tailwind v4).

Read first:
- AGENTS.md
- docs/operations/ANTIGRAVITY-REDESIGN-HANDOFF-2026-12-19.md (this handoff)
- docs/operations/CHATGPT-HANDOFF-M3-PAYPAL-LIVE-PHASE3-2026-12-19.md (prod state)
- src/styles/index.css, src/routes/AppRoutes.tsx, src/stitch/studio/Shell.tsx

Goals:
- Modern cohesive design system (GOSME product vs VividWorks corporate)
- Malay-first copy where user-facing strings already exist
- Keep all routes and API integrations; redesign presentation only unless owner approves

Do not: change Laravel billing/PayPal config, production deploys, or production DB.

After each phase: npm test && npm run lint && npm run typecheck && npm run build (and platform-staff build).

Deliver: focused commits on branch cursor/antigravity-redesign-*-011b with short summary of visual changes and pages touched.
```

Simpan peraturan projek dalam folder yang Antigravity baca (contoh peraturan/skills pada host dalam `~/.gemini/` atau rules projek) — selaraskan dengan §6 di atas.

---

## 9. Deploy (owner / Cursor — bukan Antigravity tanpa kelulusan)

| Permukaan | Skrip |
|-----------|--------|
| `vividworks.my` | `docs/infrastructure/scripts/vividworks-marketing-prod-deploy-remote.sh` |
| `gosme.my` SPA | `docs/infrastructure/scripts/gosme-saas-apex-deploy-remote.sh` |
| Platform staff SPA | `docs/infrastructure/scripts/deploy-prod-platform-staff-spa.sh` (rujuk runbook) |

Redesign **tidak live** sehingga owner deploy selepas review PR.

---

## 10. Google Antigravity — SSH ke VPS

**Ya.** Antigravity App **v2.33.0+** boleh sambung ke **Linux 64-bit** melalui **OpenSSH** (kunci dalam `~/.ssh/config`, `ssh-agent`, `IdentityFile`).

Dokumen rasmi: [Connect over SSH](https://antigravity.google/docs/ssh/) · [Working remotely](https://antigravity.google/docs/learn/working-remotely/)

### Cara ringkas (laptop Khairul)

1. Kemas kini Antigravity App ke **2.33.0+**.
2. Tambah host dalam `~/.ssh/config` (contoh **dev** sahaja):

```sshconfig
Host vividworks-dev
  HostName <IP_VPS_DEV>
  User <SSH_USER>
  IdentityFile ~/.ssh/<your_key>
  ServerAliveInterval 60
```

3. Uji: `ssh vividworks-dev` berjaya.
4. Dalam Antigravity: **Connect to SSH Host…** (palette) atau **SSH Host…** dari sidebar → pilih host → sign-in Google.
5. Buka folder projek pada VPS, contoh `~/vividworks-site`, atau **clone** repo selepas sambung.

### Syarat VPS (host)

| Syarat | Nota |
|--------|------|
| OS | Linux 64-bit (**x86_64** / **arm64**), **glibc 2.26+** — **bukan** Alpine/musl |
| SSH | `AllowTcpForwarding yes` (atau `local`) dalam `sshd_config` |
| Rangkaian | HTTPS keluar; home directory boleh tulis (`~/.antigravity-hub-server/`) |

Antigravity memasang **remote server** sendiri pada host; agen/terminal jalan **atas VPS**.

### Apa yang **tidak** disyorkan untuk redesign

| Host | Sebab |
|------|--------|
| **vm100 production API** | Kredensial SSH/API production (nama env dalam AGENTS.md) — `.env` Live, PayPal, DB prod; agen redesign tidak perlu akses ini | <!-- pragma: allowlist secret -->
| **Central PG hub** | Data sensitif; larangan migrate dari agen (lihat `AGENTS.md`) |
| **Preview/Coolify VPS** | Boleh untuk `npm run dev` **jika** owner setakaun terhad; elak deploy prod tanpa checklist |

### Pola kerja disyorkan untuk redesign

```text
Pilihan A (paling selamat): Antigravity lokal atau Remote Agents — clone GitHub, npm run dev, API ke staging.
Pilihan B: SSH ke VPS dev/preview — clone repo, branch redesign, dev server; tiada secret prod pada mesin.
Pilihan C: SSH prod — ELAK kecuali owner secara eksplicit dan kunci read-only tanpa .env production.
```

Untuk **preview** Coolify, ikut `COOLIFY-VPS-SSH-ACCESS-2026-12-05.md` — gunakan user SSH dari runbook (bukan akaun panel Coolify).

---

## 11. Akses yang owner perlu sediakan

| Akses | Untuk apa |
|-------|-----------|
| GitHub `haizamk/vividworks-site` (push) atau Origin | PR redesign |
| Google Antigravity (akaun + plan yang support SSH jika guna VPS) | Agen |
| Staging login ujian | Uji Studio/billing UI (bukan Live PayPal semasa iterasi) |
| VPS dev (opsyen) | SSH host + kunci **dedicated** `antigravity-dev` — bukan kunci prod vm100 |

**Jangan** hantar nilai secret dalam chat Antigravity; hanya nama pembolehubah dalam `laravel/.env.example`.

---

## 12. Definisi siap (acceptance)

- [ ] Token & komponen utama dokumentasi ringkas dalam PR (atau komen)  
- [ ] Semua laluan §4–§5 masih berfungsi (smoke manual atau screenshot)  
- [ ] `npm test`, lint, typecheck, build lulus (akar + `platform-staff`)  
- [ ] Halaman langganan masih memaparkan status API (Live/sandbox copy)  
- [ ] Tiada secret dalam git  
- [ ] Owner review visual sebelum deploy skrip §9  

---

## 13. Rujukan token semasa (baseline)

Fail: `src/styles/index.css` — warna `brand` `#1554e0`, `navy` `#0a1730`, set `fp-*`, font **Plus Jakarta Sans Variable**.

Antigravity bebas cadangkan palet baharu **dengan** migrasi berperingkat dan semakan kontras.