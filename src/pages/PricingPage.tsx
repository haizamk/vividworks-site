import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { pricingDisclaimer } from "../data/pricing.ts";
import { BILLING_CYCLES, type BillingCycle } from "../data/billingCycles.ts";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";
import { ComparisonTable } from "../components/pricing/ComparisonTable.tsx";
import { PricingGrid } from "../components/pricing/PricingCard.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";

const description = "Bandingkan pakej Starter, Grow dan Pro GOSME serta pilih tempoh bil yang sesuai untuk perniagaan anda.";

export default function PricingPage() {
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  return (
    <div className="gosme-marketing-page">
      <Seo title="Pakej & Harga" description={description} path="/pricing" jsonLd={graph([...organizationNodes("/pricing"), breadcrumbNode([{ name: "Utama", path: "/" }, { name: "Pakej", path: "/pricing" }])])} />
      <header className="gosme-page-hero gosme-page-hero-pricing"><div className="gosme-page-hero-orb gosme-page-hero-orb-a"/><div className="gosme-page-hero-orb gosme-page-hero-orb-b"/><div className="gosme-page-hero-inner"><span className="gosme-eyebrow"><Sparkles size={14}/> PILIH MENGIKUT KEPERLUAN</span><h1>Pakej <span>GOSME</span></h1><p>Pilih pakej yang sesuai dengan keperluan perniagaan anda. Bermula percuma, berkembang dengan lebih banyak keupayaan.</p></div></header>
      <section className="gosme-marketing-light-section gosme-pricing-page-section">
        <div className="gosme-marketing-container">
          <div className="gosme-billing-switch" role="group" aria-label="Pilih tempoh bil">
            {BILLING_CYCLES.map((item) => <button key={item.id} type="button" aria-pressed={cycle === item.id} className={cycle === item.id ? "is-active" : ""} onClick={() => setCycle(item.id)}>{item.label}{item.id === "triennial" ? <span>Nilai terbaik</span> : null}</button>)}
          </div>
          <PricingGrid cycle={cycle}/>
          <p className="gosme-pricing-disclaimer">{pricingDisclaimer}</p>
          <div className="gosme-comparison-heading"><span className="gosme-eyebrow"><Check size={14}/> PERBANDINGAN TELUS</span><h2>Bandingkan setiap pakej</h2><p>Lihat perbezaan ciri dan kapasiti sebelum membuat pilihan.</p></div>
          <ComparisonTable cycle={cycle} />
        </div>
      </section>
      <FinalCtaSection />
    </div>
  );
}
