import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { futureTarget } from "../lib/actions.ts";

export function FinalCtaSection() {
  const start = futureTarget("bina-website");
  return (
    <section className="gosme-final-cta-wrap">
      <div className="gosme-final-cta">
        <div className="gosme-final-cta-orb gosme-final-cta-orb-one" />
        <div className="gosme-final-cta-orb gosme-final-cta-orb-two" />
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[.12em] text-emerald-200"><Sparkles size={15} /> LANGKAH PERTAMA BERMULA DI SINI</span>
          <h2>Mula Bina Website Perniagaan Anda Hari Ini</h2>
          <p>Website profesional, mudah dan sesuai untuk perniagaan anda.</p>
          {start.external ? <a href={start.href} className="gosme-button-primary">Bina Website Percuma <ArrowRight size={16} /></a> : <Link to={start.href} className="gosme-button-primary">Bina Website Percuma <ArrowRight size={16} /></Link>}
        </div>
        <div className="gosme-cta-mini-preview" aria-hidden="true"><img src="/templates/sajian-signature-desktop.png" alt="" /></div>
      </div>
    </section>
  );
}
