import { ArrowRight, ArrowUpRight, Sparkles, WandSparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { futureTarget } from "../lib/actions.ts";
import { AnimatedHeroText } from "./AnimatedHeroText.tsx";

export function HeroSection() {
  const start = futureTarget("bina-website");
  return (
    <section id="utama" aria-labelledby="hero-tajuk" className="gosme-hero">
      <div className="gosme-aurora gosme-aurora-one" aria-hidden="true" />
      <div className="gosme-aurora gosme-aurora-two" aria-hidden="true" />
      <div className="gosme-hero-grid" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1320px] px-4 pb-16 pt-14 text-center sm:px-6 sm:pb-20 sm:pt-20 lg:px-8">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-300/10 px-4 py-2 text-[11px] font-extrabold tracking-[.13em] text-emerald-200 shadow-[0_0_28px_rgba(0,220,170,.14)] sm:text-xs">
          <Sparkles size={14} /> AI WEBSITE BUILDER MALAYSIA
        </div>
        <h1 id="hero-tajuk" className="mx-auto mt-7 max-w-4xl text-4xl leading-[1.02] font-extrabold tracking-[-.055em] text-white sm:text-6xl lg:text-[5.2rem]">
          Bina Website<br />Dengan <span className="gosme-gradient-text">AI</span>
        </h1>
        <p className="mt-4 text-xl font-bold tracking-[-.025em] text-white sm:text-2xl">Untuk Perniagaan Anda</p>
        <AnimatedHeroText />
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-200/85 sm:text-base">
          Website profesional, cantik dan mudah digunakan. Hanya isi maklumat perniagaan, tambah produk dan biar AI uruskan selebihnya.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {start.external ? (
            <a href={start.href} className="gosme-button-primary">Bina Website Percuma <ArrowRight size={16} /></a>
          ) : (
            <Link to={start.href} className="gosme-button-primary">Bina Website Percuma <ArrowRight size={16} /></Link>
          )}
          <Link to="/templates" className="gosme-button-ghost">Lihat Template <ArrowUpRight size={15} /></Link>
        </div>
        <div className="gosme-hero-art-wrap">
          <div className="gosme-hero-art-glow" aria-hidden="true" />
          <img
            src="/images/gosme-ai-builder-hero.webp"
            alt="Pratonton GOSME AI Builder menukar maklumat perniagaan kepada website restoran yang responsif pada komputer riba dan telefon."
            className="gosme-hero-art"
            width="1536"
            height="1024"
            fetchPriority="high"
          />
          <div className="gosme-art-caption"><WandSparkles size={15} /> Daripada maklumat perniagaan kepada website profesional</div>
        </div>
        <div className="gosme-capability-strip">
          <div><span className="gosme-strip-icon"><Sparkles size={20} /></span><span><b>AI Jana Website</b><small>Daripada maklumat anda</small></span></div>
          <div><span className="gosme-strip-icon"><span className="gosme-grid-icon">▦</span></span><span><b>Template Pilihan</b><small>Reka bentuk profesional</small></span></div>
          <div><span className="gosme-strip-icon"><span className="gosme-pencil-icon">✎</span></span><span><b>Sunting Sendiri</b><small>Dengan editor visual</small></span></div>
          <div><span className="gosme-strip-icon"><span className="gosme-layers-icon">◇</span></span><span><b>Terbit Pantas</b><small>Terus ke internet</small></span></div>
        </div>
      </div>
    </section>
  );
}
