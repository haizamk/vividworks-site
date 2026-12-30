import { Check, Crown, Leaf, Minus, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import type { PricingPlan } from "../../data/pricing.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
import { BILLING_CYCLES, planPrice, type BillingCycle } from "../../data/billingCycles.ts";
import { site } from "../../data/site.ts";
import { futureTarget } from "../../lib/actions.ts";
import { cx } from "../../lib/cx.ts";

export function PricingCard({ plan, cycle = "triennial" }: { plan: PricingPlan; cycle?: BillingCycle }) {
  const start = futureTarget("mula-percuma", { pakej: plan.id });
  const name = plan.name.toLowerCase();
  const isStarter = name.includes("starter");
  const isGrow = name.includes("grow");
  const isPro = name.includes("pro");
  const tone = isPro
    ? "gosme-marketing-plan gosme-marketing-plan-pro"
    : isGrow
      ? "gosme-marketing-plan gosme-marketing-plan-grow"
      : "gosme-marketing-plan gosme-marketing-plan-starter";
  const price = planPrice(plan.name, cycle);
  const icon = isPro ? <Crown size={22} /> : isGrow ? <Zap size={22} /> : <Leaf size={22} />;
  const suiteBuyUrl = `${site.studioBillingUrl}?plan=pro`;

  return (
    <article id={plan.id} className={cx(tone, "flex h-full flex-col")}>
      {isPro ? <span className="gosme-marketing-plan-ribbon">Access Ke GOSME SUITE</span> : null}
      <div className="flex items-center gap-3">
        <span className="gosme-marketing-plan-icon">{icon}</span>
        <div>
          <h3>{isPro ? "Pro · GOSME Suite" : plan.name}</h3>
          <p>{isStarter ? "Percuma selamanya" : isGrow ? "Paling popular" : "Sistem perniagaan siap guna"}</p>
        </div>
      </div>
      <p className="mt-5 text-sm leading-6 opacity-80">{plan.summary}</p>
      <div className="mt-6">
        <div className="flex items-baseline gap-2">
          <strong className="gosme-marketing-price">{price?.display ?? plan.price.display}</strong>
          <span className="text-xs opacity-70">{isStarter ? "/selamanya" : "/bulan"}</span>
        </div>
        <p className="mt-2 min-h-10 text-xs leading-5 opacity-75">{price?.note ?? plan.price.note}</p>
        {cycle !== "monthly" && !isStarter ? (
          <p className="mt-1 text-[11px] font-semibold text-emerald-600">
            Jumlah bayaran:{" "}
            {price
              ? `RM${price.total.toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`
              : "Rujuk pasukan kami"}
          </p>
        ) : null}
      </div>
      {isPro ? (
        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-400/50 bg-gradient-to-r from-emerald-500/15 to-amber-400/20 px-3.5 py-2 text-[11px] font-extrabold tracking-wide text-amber-200 uppercase">
          <Sparkles size={14} className="shrink-0 text-amber-300" aria-hidden="true" />
          <span>Access Ke GOSME SUITE · 1 Slot Sistem Aktif (0% Caj)</span>
        </div>
      ) : null}
      <ul className="mt-6 grid gap-3 text-sm leading-6">
        {plan.quotas?.map((quota) => (
          <li key={quota} className="flex items-start gap-2">
            <Check size={17} className="mt-1 shrink-0 text-emerald-500" aria-hidden="true" />
            <span>{quota}</span>
          </li>
        ))}
        {plan.excluded?.map((item) => (
          <li key={item} className="flex items-start gap-2 opacity-60">
            <Minus size={17} className="mt-1 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-7">
        {isPro ? (
          <div className="space-y-2">
            <a href={suiteBuyUrl} className="gosme-marketing-plan-cta">
              Langgan GOSME Suite
              <span aria-hidden="true">→</span>
            </a>
            <Link
              to="/suite"
              className="block text-center text-xs font-bold text-emerald-300 underline-offset-4 hover:underline"
            >
              Lihat Modul &amp; Demo →
            </Link>
          </div>
        ) : start.external ? (
          <a href={start.href} className="gosme-marketing-plan-cta">
            {isStarter ? "Bina Website Percuma" : "Pilih Pelan Grow"}
            <span aria-hidden="true">→</span>
          </a>
        ) : (
          <Link to={start.href} className="gosme-marketing-plan-cta">
            {isStarter ? "Bina Website Percuma" : "Pilih Pelan Grow"}
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
      <span className="sr-only">
        Kitaran bil dipilih: {BILLING_CYCLES.find((item) => item.id === cycle)?.label}
      </span>
    </article>
  );
}

export function PricingGrid({ cycle = "triennial" }: { cycle?: BillingCycle }) {
  const { plans } = useMarketingPricing();
  const visible = plans.filter((plan) => ["free", "starter", "professional"].includes(plan.id));
  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-3">
      {visible.map((plan) => (
        <PricingCard key={plan.id} plan={plan} cycle={cycle} />
      ))}
    </div>
  );
}
