import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../components/brand/Logo.tsx";
import { site } from "../data/site.ts";

export function Footer() {
  return (
    <footer className="gosme-footer">
      <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div><Link to="/#utama" aria-label="GOSME halaman utama"><Logo tone="light" size="lg" /></Link><p className="mt-5 max-w-xs text-sm leading-7 text-slate-300/75">Platform bina website dengan AI untuk usahawan dan perniagaan di Malaysia.</p><p className="mt-7 text-xs text-slate-400">© {site.year} GOSME by VividWorks. Hak cipta terpelihara.</p></div>
          <div><h3>Produk</h3><Link to="/templates">Template</Link><a href="/#ciri">Ciri-ciri</a><a href="/#harga">Harga</a></div>
          <div><h3>Sokongan</h3><Link to="/contact">Hubungi Kami</Link><a href="/#faq">FAQ</a><Link to="/how-it-works">Cara Kerja</Link></div>
          <div><h3>Syarat & Polisi</h3><Link to="/terms">Terma Penggunaan</Link><Link to="/privacy">Dasar Privasi</Link></div>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400"><span>Direka untuk perniagaan Malaysia.</span><a href="#utama" className="inline-flex items-center gap-2 hover:text-white">Kembali ke atas <ArrowUpRight size={14} /></a></div>
      </div>
    </footer>
  );
}
