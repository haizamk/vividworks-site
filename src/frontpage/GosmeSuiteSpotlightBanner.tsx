import { ArrowRight, CheckCircle2, Crown, ExternalLink, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { GOSME_SUITE_TEMPLATES } from "../data/gosmeSuiteTemplates.ts";
import { site } from "../data/site.ts";

export function GosmeSuiteSpotlightBanner() {
  const activeModules = GOSME_SUITE_TEMPLATES.filter((t) => t.status === "active");
  const buyUrl = `${site.studioBillingUrl}?plan=pro`;

  return (
    <section
      aria-labelledby="gosme-suite-spotlight-title"
      className="bg-[#f4f8ff] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[28px] border border-emerald-400/25 bg-[#06152b] p-6 text-white shadow-[0_28px_72px_rgba(6,21,43,0.28)] sm:p-10 lg:p-12">
        {/* Ambient glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 size-80 rounded-full bg-emerald-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-28 size-96 rounded-full bg-amber-400/15 blur-3xl"
        />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-12">
          {/* Left copy + CTA */}
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-amber-400/15 px-3.5 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-amber-200 uppercase">
              <Sparkles size={13} aria-hidden="true" />
              Eksklusif · Access Ke GOSME Suite
            </span>

            <h2
              id="gosme-suite-spotlight-title"
              className="mt-5 text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-white sm:text-4xl"
            >
              Bukan Sekadar Laman Web —{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200 bg-clip-text text-transparent">
                Miliki Sistem Perniagaan Siap Guna
              </span>
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-slate-200/85 sm:text-[15px]">
              Pilih template industri profesional, masukkan produk dan butiran perniagaan di Studio,
              dan terus terima tempahan atau bayaran FPX dengan{" "}
              <strong className="text-white">0% caj transaksi daripada GOSME</strong>.
            </p>

            <ul className="mt-5 grid gap-2 text-xs text-emerald-100/95 sm:grid-cols-2 sm:text-[13px]">
              {[
                "1 Slot Sistem Aktif (Bebas Pilih 5+ Template)",
                "Backend Laravel + PostgreSQL 18",
                "10 Database GDH Terurus",
                "Bayaran Selamat via PayPal",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="shrink-0 text-emerald-300" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-1 rounded-2xl border border-white/15 bg-white/5 px-4 py-2.5 backdrop-blur-xs">
              <Crown size={16} className="self-center text-amber-300" aria-hidden="true" />
              <strong className="text-xl font-extrabold text-white">RM99.90</strong>
              <span className="text-xs text-slate-300">/bulan</span>
              <span className="text-xs font-semibold text-emerald-300">
                · atau serendah RM63.89/bln (3 tahun)
              </span>
              <span className="w-full text-[11px] font-medium text-amber-200/90">
                Add-on slot tambahan RM29/bln atau RM240/thn (RM20/bln)
              </span>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={buyUrl}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 px-6 text-sm font-extrabold text-[#04231b] shadow-[0_12px_30px_rgba(16,185,129,0.35)] transition hover:-translate-y-0.5 hover:from-emerald-300 hover:to-teal-200"
              >
                <Crown size={16} aria-hidden="true" />
                Langgan GOSME Suite Sekarang
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link
                to="/suite"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                Lihat Semua Modul &amp; Demo
              </Link>
            </div>
          </div>

          {/* Right module preview mosaic */}
          <div className="lg:col-span-6">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="font-bold tracking-wider text-emerald-200 uppercase">
                {activeModules.length} Modul Aktif · Backend Sebenar
              </span>
              <Link to="/suite" className="font-semibold text-amber-200 hover:underline">
                Terokai semua →
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {activeModules.map((mod, idx) => (
                <Link
                  key={mod.id}
                  to={mod.demoUrl || "/suite"}
                  className={`group relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 transition hover:-translate-y-0.5 hover:border-emerald-300/60 ${
                    idx === 0 ? "col-span-2 aspect-[16/9] sm:col-span-2 sm:aspect-[16/9]" : "aspect-[4/3]"
                  }`}
                >
                  <img
                    src={mod.image}
                    alt={mod.title}
                    loading="lazy"
                    className="size-full object-cover object-center transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#06152b]/95 via-[#06152b]/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
                        v{mod.version}
                      </p>
                      <p className="truncate text-xs font-extrabold text-white">{mod.title}</p>
                    </div>
                    <ExternalLink
                      size={13}
                      className="shrink-0 text-white/75 transition group-hover:text-emerald-300"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
