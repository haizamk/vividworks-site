import { Check, Crown, Leaf, Minus, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import type { PricingPlan } from "../../data/pricing.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
import { BILLING_CYCLES, planPrice, type BillingCycle } from "../../data/billingCycles.ts";
import { futureTarget } from "../../lib/actions.ts";
import { cx } from "../../lib/cx.ts";

export function PricingCard({ plan, cycle = "triennial" }: { plan: PricingPlan; cycle?: BillingCycle }) {
  const start = futureTarget("mula-percuma", { pakej: plan.id });
  const name = plan.name.toLowerCase();
  const isStarter = name.includes("starter");
  const isGrow = name.includes("grow");
  const isPro = name.includes("pro");
  const tone = isPro ? "gosme-marketing-plan gosme-marketing-plan-pro" : isGrow ? "gosme-marketing-plan gosme-marketing-plan-grow" : "gosme-marketing-plan gosme-marketing-plan-starter";
  const price = planPrice(plan.name, cycle);
  const icon = isPro ? <Crown size={22} /> : isGrow ? <Zap size={22} /> : <Leaf size={22} />;

  return (
    <article id={plan.id} className={cx(tone, "flex h-full flex-col")}>
      {isPro ? <span className="gosme-marketing-plan-ribbon">Kapasiti Tinggi</span> : null}
      <div className="flex items-center gap-3">
        <span className="gosme-marketing-plan-icon">{icon}</span>
        <div><h3>{plan.name}</h3><p>{isStarter ? "Percuma selamanya" : isGrow ? "Paling popular" : "Untuk perniagaan berkembang"}</p></div>
      </div>
      <p className="mt-5 text-sm leading-6 opacity-80">{plan.summary}</p>
      <div className="mt-6">
        <div className="flex items-baseline gap-2"><strong className="gosme-marketing-price">{price?.display ?? plan.price.display}</strong><span className="text-xs opacity-70">{isStarter ? "/selamanya" : "/bulan"}</span></div>
        <p className="mt-2 min-h-10 text-xs leading-5 opacity-75">{price?.note ?? plan.price.note}</p>
        {cycle !== "monthly" && !isStarter ? <p className="mt-1 text-[11px] font-semibold text-emerald-600">Jumlah bayaran: {price ? `RM${price.total.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "Rujuk pasukan kami"}</p> : null}
      </div>
      <ul className="mt-6 grid gap-3 text-sm leading-6">
        {plan.quotas?.map((quota) => <li key={quota} className="flex items-start gap-2"><Check size={17} className="mt-1 shrink-0 text-emerald-500" aria-hidden="true" /><span>{quota}</span></li>)}
        {plan.excluded?.map((item) => <li key={item} className="flex items-start gap-2 opacity-60"><Minus size={17} className="mt-1 shrink-0 text-slate-400" aria-hidden="true" /><span>{item}</span></li>)}
      </ul>
      <div className="mt-auto pt-7">
        {isPro ? (
          <button type="button" disabled aria-disabled="true" title="Pakej Pro akan dibuka untuk tempahan dalam masa terdekat." className="gosme-marketing-plan-cta gosme-marketing-plan-cta-disabled">Pakej Pro Akan Datang</button>
        ) : (
          start.external
            ? <a href={start.href} className="gosme-marketing-plan-cta">{isStarter ? "Bina Website Percuma" : "Pilih Pelan Grow"}<span aria-hidden="true">→</span></a>
            : <Link to={start.href} className="gosme-marketing-plan-cta">{isStarter ? "Bina Website Percuma" : "Pilih Pelan Grow"}<span aria-hidden="true">→</span></Link>
        )}
      </div>
      <span className="sr-only">Kitaran bil dipilih: {BILLING_CYCLES.find((item) => item.id === cycle)?.label}</span>
    </article>
  );
}

export function PricingGrid({ cycle = "triennial" }: { cycle?: BillingCycle }) {
  const { plans } = useMarketingPricing();
  const visible = plans.filter((plan) => ["free", "starter", "professional"].includes(plan.id));
  return <div className="grid items-stretch gap-5 lg:grid-cols-3">{visible.map((plan) => <PricingCard key={plan.id} plan={plan} cycle={cycle} />)}</div>;
}
