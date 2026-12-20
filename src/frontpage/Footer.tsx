import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/brand/Logo.tsx";
import { site } from "../data/site.ts";
import { futureTarget } from "../lib/actions.ts";
import { frontNav } from "./content.ts";

const productLinks = [
  { label: "Templat Industri", href: "/templates" },
  { label: "Cara Kerja", href: "/how-it-works" },
  { label: "Perbandingan Pelan", href: "/pricing" },
  { label: "Soalan Lazim", href: "/faq" },
] as const;

export function Footer() {
  const start = futureTarget("bina-website");

  return (
    <footer className="relative overflow-hidden border-t border-hairline-grey bg-[#F7F7F5] text-studio-ink">
      {/* Subtle OFF+BRAND circular editorial line graphics */}
      <svg
        viewBox="0 0 800 500"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 h-full w-auto opacity-30"
      >
        <circle cx="520" cy="240" r="220" fill="none" stroke="#051303" strokeWidth="0.75" strokeDasharray="3 4" />
        <circle cx="520" cy="240" r="340" fill="none" stroke="#051303" strokeWidth="0.75" strokeDasharray="3 4" />
      </svg>

      <div className="relative mx-auto max-w-[1300px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 border-b border-hairline-grey pb-8">
          <Link to="/#utama" aria-label="gosme.my, halaman utama" className="rounded-full">
            <Logo size="sm" />
          </Link>

          <Link
            to="/contact"
            className="inline-flex min-h-9 items-center gap-2 rounded-full border border-studio-ink/25 bg-gallery-white px-4 py-1.5 font-mono text-[11px] tracking-[0.06em] text-studio-ink uppercase transition-colors duration-150 hover:bg-studio-ink hover:text-gallery-white"
          >
            Hubungi
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        {/* OFF+BRAND split layout: oversized display left, compact link columns right */}
        <div className="mt-12 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-[2.25rem] leading-[1.02] font-semibold tracking-[-0.04em] text-studio-ink uppercase sm:text-[3.5rem]">
              Jom bina laman web bisnes anda bersama.
            </h2>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {start.external ? (
                <a
                  href={start.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-studio-ink bg-transparent px-6 py-2.5 font-mono text-xs tracking-[0.05em] text-studio-ink uppercase transition-colors duration-150 hover:bg-studio-ink hover:text-gallery-white"
                >
                  Mula Percuma
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={start.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-studio-ink bg-transparent px-6 py-2.5 font-mono text-xs tracking-[0.05em] text-studio-ink uppercase transition-colors duration-150 hover:bg-studio-ink hover:text-gallery-white"
                >
                  Mula Percuma
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
            <div>
              <h3 className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">Peta Laman</h3>
              <ul className="mt-4 space-y-2.5">
                {frontNav.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.href}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-studio-ink uppercase transition-opacity duration-150 hover:opacity-65"
                    >
                      {item.label}
                      <ArrowRight size={11} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">Produk</h3>
              <ul className="mt-4 space-y-2.5">
                {productLinks.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-studio-ink uppercase transition-opacity duration-150 hover:opacity-65"
                    >
                      {item.label}
                      <ArrowUpRight size={11} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <h3 className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">Operasi</h3>
              <ul className="mt-4 space-y-2 font-mono text-xs text-studio-ink uppercase">
                <li>Kuala Lumpur</li>
                <li>Malaysia</li>
                <li className="pt-2 text-[11px] normal-case text-soft-graphite">VividWorks · GOSME</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom utility links + oversized wordmark */}
        <div className="mt-14 flex flex-col items-start justify-between gap-6 border-t border-hairline-grey pt-8 sm:flex-row sm:items-end">
          <div className="flex flex-wrap items-center gap-6 font-mono text-[11px] tracking-[0.06em] text-soft-graphite uppercase">
            <Link to="/privacy" className="inline-flex items-center gap-1 hover:text-studio-ink">
              Dasar Privasi
              <ArrowRight size={11} aria-hidden="true" />
            </Link>
            <Link to="/terms" className="inline-flex items-center gap-1 hover:text-studio-ink">
              Terma Perkhidmatan
              <ArrowRight size={11} aria-hidden="true" />
            </Link>
            <span>© {site.year} GOSME · VividWorks</span>
          </div>

          <p
            className="text-4xl leading-none font-extrabold tracking-[-0.04em] text-studio-ink sm:text-5xl"
            aria-hidden="true"
          >
            gosme<span className="text-gosme">.my</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
