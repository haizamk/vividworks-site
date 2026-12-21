import { useState } from "react";
import { ArrowUpRight, Check, HelpCircle, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useMarketingPricing } from "../context/MarketingPricingContext.tsx";
import { pricingDisclaimer } from "../data/pricing.ts";
import { futureTarget } from "../lib/actions.ts";
import { cx } from "../lib/cx.ts";

type BillingCycle = "monthly" | "yearly" | "biennial" | "triennial";

const FIXED_LUMPSUM_PRICES: Record<string, Record<BillingCycle, number>> = {
  grow: { monthly: 49.9, yearly: 500, biennial: 900, triennial: 1100 },
  pro: { monthly: 99.9, yearly: 1000, biennial: 1900, triennial: 2300 },
};

const BILLING_CYCLES: ReadonlyArray<{
  id: BillingCycle;
  label: string;
  months: number;
  discountPct: number;
  badge?: string;
}> = [
  { id: "monthly", label: "Bulanan", months: 1, discountPct: 0 },
  { id: "yearly", label: "Tahunan", months: 12, discountPct: 10, badge: "Jimat" },
  { id: "biennial", label: "2 Tahun", months: 24, discountPct: 20, badge: "Popular" },
  { id: "triennial", label: "3 Tahun", months: 36, discountPct: 35, badge: "Terbaik" },
];

function formatRinggit(amount: number): string {
  return Number.isInteger(amount) ? `RM${amount}` : `RM${amount.toFixed(2)}`;
}

export function PricingSection() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const start = futureTarget("bina-website");

  return (
    <section
      id="harga"
      aria-labelledby="harga-tajuk"
      className="scroll-mt-20 border-t border-hairline-grey bg-[#F7F8F7] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        {/* Plnty-inspired header + billing toggle bar */}
        <div className="text-center">
          <h2
            id="harga-tajuk"
            className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.04em] text-studio-ink sm:text-[3rem]"
          >
            Pilih pelan GOSME terbaik untuk anda
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-[1.55] text-soft-graphite sm:text-base">
            Mula percuma dengan Starter RM0, atau naik taraf ke Grow dan Pro apabila perniagaan anda berkembang.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <a
            href="#faq"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-hairline-grey bg-gallery-white px-4 py-2 text-xs font-medium text-studio-ink transition-colors duration-150 hover:bg-mist-grey/60"
          >
            <HelpCircle size={14} aria-hidden="true" />
            Tidak pasti pelan mana sesuai?
          </a>

          <div
            role="group"
            aria-label="Tempoh bil"
            className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-hairline-grey bg-gallery-white p-1 sm:inline-flex sm:w-auto sm:items-center sm:rounded-full"
          >
            {BILLING_CYCLES.map((item) => {
              const active = cycle === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCycle(item.id)}
                  aria-pressed={active}
                  className={cx(
                    "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 sm:rounded-full sm:px-3.5 sm:py-1.5",
                    active ? "bg-studio-ink text-gallery-white" : "text-soft-graphite hover:text-studio-ink",
                  )}
                >
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span
                      className={cx(
                        "rounded-full px-1.5 py-0.5 text-[10px]",
                        active ? "bg-white/15 text-gallery-white" : "bg-gosme-soft text-gosme",
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 side-by-side plan cards (Plnty proportions mapped onto Deserve Studio light tokens) */}
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const isRecommended = Boolean(plan.recommended || plan.id === "starter");

            let mainPrice = plan.price.display;
            let strikePrice: string | null = null;
            let periodSuffix = "";
            let savingsNote = plan.price.note;

            const planNameLower = plan.name.toLowerCase();
            const isFreePlan = plan.id.toLowerCase() === "free" || planNameLower.includes("starter");
            const fixedMap = isFreePlan
              ? undefined
              : planNameLower.includes("grow")
                ? FIXED_LUMPSUM_PRICES.grow
                : planNameLower.includes("pro")
                  ? FIXED_LUMPSUM_PRICES.pro
                  : FIXED_LUMPSUM_PRICES[plan.id.toLowerCase()];

            if (isFreePlan) {
              mainPrice = "RM0";
              periodSuffix = "/selamanya";
              savingsNote = "Tiada kad kredit diperlukan";
            } else if (fixedMap || (typeof plan.price.monthlyAmount === "number" && plan.price.monthlyAmount > 0)) {
              const activeCycle = BILLING_CYCLES.find((c) => c.id === cycle) ?? BILLING_CYCLES[3];
              const baseMonthly = fixedMap ? fixedMap.monthly : (plan.price.monthlyAmount as number);
              if (activeCycle.months > 1) {
                const totalLumpSum = fixedMap
                  ? fixedMap[activeCycle.id]
                  : Math.round(baseMonthly * (1 - activeCycle.discountPct / 100) * activeCycle.months * 100) / 100;
                const perMonth = totalLumpSum / activeCycle.months;
                const totalSavings = Math.round((baseMonthly * activeCycle.months - totalLumpSum));
                mainPrice = formatRinggit(Math.round(perMonth * 100) / 100);
                strikePrice = formatRinggit(baseMonthly);
                periodSuffix = "/bulan*";
                const tag = activeCycle.id === "triennial" ? " · Nilai Terbaik" : "";
                savingsNote = `Bayaran sekali ${formatRinggit(totalLumpSum)} untuk ${activeCycle.months} bulan · Jimat ${formatRinggit(totalSavings)}${tag}`;
              } else {
                mainPrice = formatRinggit(baseMonthly);
                periodSuffix = "/bulan";
                savingsNote = fixedMap
                  ? `Fleksibel, batal bila-bila masa — atau jimat sehingga ${formatRinggit(
                      Math.round(fixedMap.monthly * 36 - fixedMap.triennial),
                    )} dengan pakej 3 tahun.`
                  : "Fleksibel, boleh batal bila-bila masa.";
              }
            }

            return (
              <article
                key={plan.id}
                className={cx(
                  "flex h-full flex-col border bg-gallery-white p-6 transition-colors duration-200",
                  isRecommended ? "border-studio-ink ring-1 ring-studio-ink" : "border-hairline-grey",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-semibold tracking-[-0.025em] text-studio-ink">{plan.name}</h3>
                  <span
                    className={cx(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium",
                      isRecommended
                        ? "bg-studio-ink text-gallery-white"
                        : "border border-hairline-grey bg-[#FAFAF9] text-soft-graphite",
                    )}
                  >
                    {plan.badge}
                  </span>
                </div>

                <p className="mt-2.5 text-xs leading-[1.55] text-soft-graphite">{plan.summary}</p>

                {/* Quota summary box (Plnty-style) */}
                {plan.quotas && plan.quotas.length > 0 ? (
                  <div className="mt-5 border border-hairline-grey bg-[#F7F8F7] p-3.5">
                    <p className="font-mono text-[10px] tracking-[0.06em] text-soft-graphite uppercase">
                      Kuota &amp; Kapasiti
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs font-medium text-studio-ink">
                      {plan.quotas.map((quota) => (
                        <li key={quota} className="flex items-start gap-2">
                          <span className="mt-1.5 size-1 shrink-0 rounded-full bg-studio-ink" aria-hidden="true" />
                          <span>{quota}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Price block */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-2">
                    {strikePrice ? (
                      <span className="vw-tabular-nums text-base text-soft-graphite/60 line-through">
                        {strikePrice}
                      </span>
                    ) : null}
                    <span className="vw-tabular-nums text-3xl font-semibold tracking-[-0.04em] text-studio-ink">
                      {mainPrice}
                    </span>
                    {periodSuffix ? <span className="text-xs text-soft-graphite">{periodSuffix}</span> : null}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-[1.45] text-soft-graphite">{savingsNote}</p>
                </div>

                {/* CTA pill button */}
                <div className="mt-5">
                  {planNameLower.includes("pro") ? (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex min-h-10 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-hairline-grey bg-[#F3F4F3] px-4 py-2 text-xs font-medium text-soft-graphite/70"
                    >
                      Akan Datang
                    </button>
                  ) : plan.cta.intent === "contact" ? (
                    <Link
                      to={`/contact?pakej=${plan.id}`}
                      className={cx(
                        "inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-opacity duration-150",
                        isRecommended
                          ? "bg-studio-ink text-gallery-white hover:opacity-90"
                          : "border border-studio-ink bg-gallery-white text-studio-ink hover:bg-mist-grey/60",
                      )}
                    >
                      {plan.cta.label}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  ) : start.external ? (
                    <a
                      href={start.href}
                      className={cx(
                        "inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-opacity duration-150",
                        isRecommended
                          ? "bg-studio-ink text-gallery-white hover:opacity-90"
                          : "border border-studio-ink bg-gallery-white text-studio-ink hover:bg-mist-grey/60",
                      )}
                    >
                      {plan.cta.label}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={start.href}
                      className={cx(
                        "inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-opacity duration-150",
                        isRecommended
                          ? "bg-studio-ink text-gallery-white hover:opacity-90"
                          : "border border-studio-ink bg-gallery-white text-studio-ink hover:bg-mist-grey/60",
                      )}
                    >
                      {plan.cta.label}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                  )}
                </div>

                {/* Feature checklist */}
                <ul className="mt-6 flex-1 space-y-2.5 border-t border-hairline-grey pt-5">
                  {plan.features.map((feature) => (
                    <li key={feature.id} className="flex items-start gap-2 text-xs leading-[1.5] text-studio-ink">
                      <Check size={14} className="mt-0.5 shrink-0 text-gosme" aria-hidden="true" />
                      <span>{feature.value}</span>
                    </li>
                  ))}
                  {plan.excluded?.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-[1.5] text-soft-graphite/60"
                    >
                      <X size={14} className="mt-0.5 shrink-0 text-soft-graphite/50" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs leading-[1.6] text-soft-graphite">
          {pricingDisclaimer}{" "}
          <Link to="/pricing" className="font-medium text-studio-ink underline underline-offset-4">
            Lihat jadual perbandingan penuh
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
