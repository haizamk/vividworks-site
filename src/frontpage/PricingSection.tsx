import { useState } from "react";
import { ArrowRight, Check, Crown, Leaf, Minus, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useMarketingPricing } from "../context/MarketingPricingContext.tsx";
import { BILLING_CYCLES, planPrice, type BillingCycle } from "../data/billingCycles.ts";
import { site } from "../data/site.ts";
import { futureTarget } from "../lib/actions.ts";

export function PricingSection() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const start = futureTarget("bina-website");
  const suiteBuyUrl = `${site.studioBillingUrl}?plan=pro`;
  const visiblePlans = [
    { key: "free", title: "Starter", priceKey: "Starter", icon: Leaf, tone: "starter" },
    { key: "starter", title: "Grow", priceKey: "Grow", icon: Zap, tone: "grow" },
    { key: "professional", title: "GOSME Suite", priceKey: "Pro", icon: Crown, tone: "pro" },
  ]
    .map((item) => ({ ...item, plan: plans.find((plan) => plan.id === item.key) }))
    .filter((item) => item.plan);

  return (
    <section id="harga" className="gosme-pricing-section" aria-labelledby="harga-tajuk">
      <div className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="text-center">
          <span className="gosme-section-kicker">
            <Sparkles size={13} /> PILIH MENGIKUT KEPERLUAN
          </span>
          <h2 id="harga-tajuk" className="gosme-section-title">
            Pakej GOSME
          </h2>
          <p className="gosme-section-subtitle">
            Pilih pakej yang sesuai dengan keperluan perniagaan anda.
          </p>
          <div className="gosme-billing-toggle" role="group" aria-label="Tempoh bil">
            {BILLING_CYCLES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={cycle === item.id}
                className={cycle === item.id ? "active" : ""}
                onClick={() => setCycle(item.id)}
              >
                {item.label}
                {item.id === "triennial" ? <small>Nilai terbaik</small> : null}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 grid items-stretch gap-5 lg:grid-cols-3">
          {visiblePlans.map(({ plan, title, priceKey, icon: Icon, tone }) => {
            if (!plan) return null;
            const price = planPrice(priceKey, cycle);
            const ctaLabel =
              tone === "starter" ? "Bina Website Percuma" : "Pilih Pelan Grow";
            const features =
              plan.quotas ??
              plan.features
                .filter((f) => f.confirmed)
                .slice(0, 5)
                .map((f) => f.value);
            const excluded = plan.excluded ?? [];
            return (
              <article key={plan.id} className={`gosme-plan-card gosme-plan-${tone}`}>
                {tone === "pro" ? (
                  <span className="gosme-plan-recommended">Access Ke GOSME SUITE</span>
                ) : null}
                <div className="gosme-plan-heading">
                  <span className="gosme-plan-icon">
                    <Icon size={24} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <span>
                      {tone === "starter"
                        ? "Percuma Selamanya"
                        : tone === "grow"
                          ? "Paling Popular"
                          : "Semi-Custom + Backend"}
                    </span>
                  </div>
                </div>
                <p className="gosme-plan-summary">{plan.summary}</p>
                <div className="gosme-plan-price">
                  <strong>{price?.display ?? plan.price.display}</strong>
                  <span>{tone === "starter" ? "/selamanya" : "/bulan"}</span>
                </div>
                <p className="gosme-plan-note">{price?.note ?? plan.price.note}</p>
                {cycle !== "monthly" && tone !== "starter" && price ? (
                  <p className="gosme-plan-total">
                    Bayaran sekali:{" "}
                    {`RM${price.total.toLocaleString("en-MY", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`}
                  </p>
                ) : null}
                {tone === "pro" ? (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300/45 bg-gradient-to-r from-emerald-500/20 to-amber-400/20 px-3.5 py-2 text-[11px] font-extrabold tracking-wide text-amber-200 uppercase">
                    <Sparkles size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
                    <span>Access Ke GOSME SUITE · 1 Slot Sistem Aktif</span>
                  </div>
                ) : null}
                <ul className="gosme-plan-features">
                  {features.map((feature) => (
                    <li key={feature}>
                      <Check size={17} aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                  {excluded.map((item) => (
                    <li key={item} className="gosme-plan-feature-excluded">
                      <Minus size={17} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                {tone === "pro" ? (
                  <div className="mt-auto space-y-2 pt-3">
                    <a href={suiteBuyUrl} className="gosme-plan-button">
                      Langgan GOSME Suite
                      <ArrowRight size={16} />
                    </a>
                    <Link
                      to="/suite"
                      className="block text-center text-xs font-bold text-emerald-300 underline-offset-4 hover:underline"
                    >
                      Terokai Modul &amp; Demo →
                    </Link>
                  </div>
                ) : (
                  <a href={start.href} className="gosme-plan-button">
                    {ctaLabel}
                    <ArrowRight size={16} />
                  </a>
                )}
              </article>
            );
          })}
        </div>
        <div className="mt-10 flex justify-center">
          <Link to="/bandingkan-pelan" className="gosme-outline-button gosme-compare-cta">
            Bandingkan Plan Kami
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
