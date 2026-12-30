import {
  ArrowRight,
  Check,
  Cloud,
  CreditCard,
  Database,
  ExternalLink,
  Layers,
  LayoutTemplate,
  Rocket,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/seo/Seo.tsx";
import { GOSME_SUITE_TEMPLATES } from "../data/gosmeSuiteTemplates.ts";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";

const description =
  "GOSME Suite ialah pelan khas semi-custom lengkap dengan backend sebenar. Pilih template industri, masukkan maklumat & produk di Studio, dan terus berniaga dengan 0% caj transaksi daripada GOSME.";

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: LayoutTemplate,
    title: "Pilih Template Industri",
    desc: "Susun atur profesional ditetapkan kemas supaya sentiasa pantas, teratur dan mesra telefon tanpa risiko rosak.",
  },
  {
    number: "02",
    icon: SlidersHorizontal,
    title: "Masukkan Butiran & Produk",
    desc: "Ubah nama kedai, logo, warna jenama, gambar hero, katalog produk, harga, kos penghantaran dan kunci FPX di Studio.",
  },
  {
    number: "03",
    icon: Rocket,
    title: "Terbit 1-Klik ke Subdomain",
    desc: "Terus live di subdomain anda lengkap dengan backend sebenar, pengurusan pesanan, CRM pelanggan dan tracking.",
  },
] as const;

const BACKEND_PILLARS = [
  {
    icon: Database,
    title: "Backend Laravel + PostgreSQL 18",
    desc: "Storan data pesanan, produk, stok dan pelanggan yang selamat dengan kunci stok atomik.",
  },
  {
    icon: CreditCard,
    title: "BYO ToyyibPay & Billplz (0% Caj)",
    desc: "Gunakan akaun merchant sendiri — wang jualan masuk terus kepada anda tanpa caj komisen GOSME.",
  },
  {
    icon: SlidersHorizontal,
    title: "Panel Urus GOSME Studio",
    desc: "Kemaskini produk, varian, kupon, tracking kurier dan eksport CSV pelanggan terus dari papan pemuka.",
  },
  {
    icon: Cloud,
    title: "Cloudflare R2 & Subdomain Pantas",
    desc: "Muat naik logo, gambar hero dan foto produk ke storan R2 laju serta terbit terus ke subdomain anda.",
  },
] as const;

export default function GosmeSuitePage() {
  return (
    <div className="gosme-marketing-page">
      <Seo
        title="GOSME Suite — Laman Web & Sistem Perniagaan Semi-Custom"
        description={description}
        path="/suite"
        jsonLd={graph([
          ...organizationNodes("/suite"),
          breadcrumbNode([
            { name: "Utama", path: "/" },
            { name: "GOSME Suite", path: "/suite" },
          ]),
        ])}
      />

      {/* HERO */}
      <header className="gosme-page-hero">
        <div className="gosme-page-hero-orb gosme-page-hero-orb-a" />
        <div className="gosme-page-hero-orb gosme-page-hero-orb-b" />
        <div className="gosme-page-hero-inner">
          <span className="gosme-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            PELAN KHAS SEMI-CUSTOM · LENGKAP DENGAN BACKEND
          </span>
          <h1>
            GOSME Suite — Pilih Template, <span>Setup &amp; Terus Berniaga</span>
          </h1>
          <p>
            Tidak perlu bina sistem dari kosong atau risau susun atur rosak. Anda hanya pilih
            template mengikut jenis perniagaan, masukkan maklumat &amp; produk di Studio, dan
            terbit terus ke subdomain dengan <strong>0% caj transaksi daripada GOSME</strong>.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/kedai-demo" className="gosme-button-primary">
              Cuba Demo Kedai Runcit
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/bandingkan-pelan" className="gosme-button-ghost">
              Bandingkan Pelan
            </Link>
          </div>
        </div>
      </header>

      {/* 3-STEP WORKFLOW */}
      <section className="gosme-marketing-light-section py-16 sm:py-20">
        <div className="gosme-marketing-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="gosme-section-kicker">
              <Layers size={13} aria-hidden="true" />
              KONSEP SEMI-CUSTOM
            </span>
            <h2 className="gosme-section-title">3 Langkah Ringkas ke Sistem Live</h2>
            <p className="gosme-section-subtitle">
              Pelan <strong>Starter</strong> dan <strong>Grow</strong> kekal sebagai laman web asas.
              <strong> GOSME Suite</strong> ialah naik taraf khas bagi perniagaan yang perlukan
              sistem jualan dan operasi siap guna.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((step) => (
              <article
                key={step.number}
                className="rounded-3xl border border-[#d5e2f1] bg-white p-6 shadow-[0_14px_34px_rgba(24,59,101,0.07)]"
              >
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[#e2faf2] text-[#0b7a5c]">
                    <step.icon size={22} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-black tracking-[0.14em] text-[#8ba0b8]">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-[#10213d]">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#52657e]">{step.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 MAIN TEMPLATES */}
      <section id="template-suite" className="bg-[#eaf3ff] py-16 sm:py-20">
        <div className="gosme-marketing-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="gosme-section-kicker">
              <Sparkles size={13} aria-hidden="true" />
              KATALOG MODUL &amp; TEMPLATE
            </span>
            <h2 className="gosme-section-title">Koleksi Template Sistem GOSME Suite</h2>
            <p className="gosme-section-subtitle">
              Kini aktif dengan <strong>Kedai Moden v1.0</strong>, <strong>Sajian Moden v1.0</strong>,{" "}
              <strong>StayLoka v1.0</strong>, <strong>ServisLoka v1.0</strong> dan{" "}
              <strong>AutoPro Garage v1.0 (Bengkel Kereta)</strong> — diikuti modul perniagaan lain
              secara berperingkat.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {GOSME_SUITE_TEMPLATES.map((tpl) => {
              const isActive = tpl.status === "active";
              return (
                <article
                  key={tpl.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-[#d5e2f1] bg-white shadow-[0_18px_40px_rgba(24,59,101,0.08)] transition hover:-translate-y-1 hover:shadow-[0_24px_48px_rgba(24,59,101,0.13)]"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#dce8f6]">
                    <img
                      src={tpl.image}
                      alt={tpl.title}
                      loading="lazy"
                      className="size-full object-cover object-center"
                    />
                    <span className="absolute top-3.5 left-3.5 rounded-full bg-[#06152b]/85 px-3 py-1 text-[11px] font-bold tracking-wide text-white backdrop-blur-xs">
                      {tpl.orderLabel} · v{tpl.version}
                    </span>
                    <span
                      className={
                        isActive
                          ? "absolute top-3.5 right-3.5 rounded-full bg-[#0f6b54] px-3 py-1 text-[11px] font-bold text-white shadow-sm"
                          : "absolute top-3.5 right-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#475569] shadow-sm"
                      }
                    >
                      {tpl.badge}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[11px] font-extrabold tracking-[0.12em] text-[#078e78] uppercase">
                      {tpl.moduleLabel}
                    </p>
                    <h3 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#10213d]">
                      {tpl.title}
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-[#64748b]">{tpl.industry}</p>
                    <p className="mt-3 text-sm leading-6 text-[#4b5e76]">{tpl.summary}</p>

                    <ul className="mt-4 space-y-2 text-[13px] text-[#243650]">
                      {tpl.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check
                            size={16}
                            className="mt-0.5 shrink-0 text-[#08b987]"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
                      {isActive && tpl.demoUrl ? (
                        <>
                          <Link
                            to={tpl.demoUrl}
                            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0f6b54] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#095640]"
                          >
                            Cuba Demo Live
                            <ExternalLink size={14} aria-hidden="true" />
                          </Link>
                          <span className="text-xs font-semibold text-[#0f6b54]">
                            Tersedia di Studio sekarang
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="inline-flex h-10 items-center rounded-full bg-[#f1f5f9] px-4 text-xs font-semibold text-[#475569]">
                            Dalam Pembinaan — Dibuka Secara Berperingkat
                          </span>
                          <Link
                            to="/contact"
                            className="text-xs font-bold text-[#0f6b54] underline-offset-4 hover:underline"
                          >
                            Tanya / Tempah Awal →
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 rounded-3xl border border-[#b8d8cc] bg-[#eefaf5] p-6 text-center sm:p-7">
            <p className="text-sm font-semibold leading-6 text-[#0f3f30]">
              Koleksi template khas <strong>GOSME Suite</strong> akan terus ditambah mengikut
              keperluan industri SME Malaysia. Apabila koleksi berkembang, direktori katalog khas
              GOSME Suite akan dibuka terus daripada halaman ini.
            </p>
          </div>
        </div>
      </section>

      {/* REAL BACKEND HIGHLIGHT */}
      <section className="gosme-marketing-light-section py-16 sm:py-20">
        <div className="gosme-marketing-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="gosme-section-kicker">
              <Database size={13} aria-hidden="true" />
              INFRASTRUKTUR &amp; BACKEND SEBENAR
            </span>
            <h2 className="gosme-section-title">Bukan Sekadar Reka Bentuk Cantik</h2>
            <p className="gosme-section-subtitle">
              Setiap laman GOSME Suite disokong oleh backend penuh yang hidup di produksi — bukan
              borang statik semata-mata.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {BACKEND_PILLARS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#d5e2f1] bg-white p-5 shadow-[0_10px_28px_rgba(24,59,101,0.06)]"
              >
                <span className="grid size-10 place-items-center rounded-xl bg-[#e2faf2] text-[#0b7a5c]">
                  <item.icon size={19} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-[#10213d]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-[#52657e]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </div>
  );
}
