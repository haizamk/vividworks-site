import { useState } from "react";
import { comparisonRows, comparisonValue } from "../../data/pricing.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";
import { cx } from "../../lib/cx.ts";

type BillingCycle = "monthly" | "yearly" | "biennial" | "triennial";

const BILLING_CYCLES: ReadonlyArray<{ id: BillingCycle; label: string; months: number }> = [
  { id: "monthly", label: "Bulanan", months: 1 },
  { id: "yearly", label: "Tahunan", months: 12 },
  { id: "biennial", label: "2 Tahun", months: 24 },
  { id: "triennial", label: "3 Tahun", months: 36 },
];

const FIXED_LUMPSUM_PRICES: Record<string, Record<BillingCycle, number>> = {
  grow: { monthly: 49.9, yearly: 500, biennial: 900, triennial: 1100 },
  pro: { monthly: 99.9, yearly: 1000, biennial: 1900, triennial: 2300 },
};

function formatRinggit(amount: number): string {
  return Number.isInteger(amount) ? `RM${amount}` : `RM${amount.toFixed(2)}`;
}

export function ComparisonTable() {
  const { plans } = useMarketingPricing();
  const [cycle, setCycle] = useState<BillingCycle>("triennial");
  const visibleRows = comparisonRows.filter((row) => {
    const idLower = row.id.toLowerCase();
    const labelLower = row.label.toLowerCase();
    return idLower !== "status" && !labelLower.includes("status pelan");
  });

  function renderPriceForPlan(planName: string, fallback: string): string {
    const lower = planName.toLowerCase();
    if (lower.includes("starter")) return "RM0 / selamanya";
    const fixed = lower.includes("grow")
      ? FIXED_LUMPSUM_PRICES.grow
      : lower.includes("pro")
        ? FIXED_LUMPSUM_PRICES.pro
        : undefined;
    if (!fixed) return fallback;
    if (cycle === "monthly") return `${formatRinggit(fixed.monthly)}/bulan`;
    const active = BILLING_CYCLES.find((c) => c.id === cycle) ?? BILLING_CYCLES[3];
    const total = fixed[cycle];
    const perMonth = total / active.months;
    return `${formatRinggit(Math.round(perMonth * 100) / 100)}/bln (${formatRinggit(total)}/${active.label.toLowerCase()})`;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted xl:hidden">Leret jadual ke tepi untuk melihat semua pakej.</p>
        <div
          role="group"
          aria-label="Tempoh bil perbandingan"
          className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-line bg-white p-1 sm:inline-flex sm:w-auto sm:items-center sm:rounded-full"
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
                  "cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors sm:rounded-full",
                  active ? "bg-[#051303] text-white" : "text-muted hover:text-[#051303]",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Perbandingan pakej gosme.my mengikut kitaran bil yang dipilih.
          </caption>
          <thead className="bg-surface text-navy">
            <tr>
              <th scope="col" className="sticky left-0 bg-surface px-4 py-3 font-semibold">
                Ciri
              </th>
              {plans.map((plan) => (
                <th key={plan.id} scope="col" className="px-4 py-3 font-semibold">
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const isPriceRow = row.id.toLowerCase() === "price" || row.label.toLowerCase().includes("harga");
              return (
                <tr key={row.id} className="border-t border-line">
                  <th scope="row" className="sticky left-0 bg-white px-4 py-3 font-medium text-navy">
                    {row.label}
                  </th>
                  {plans.map((plan) => {
                    const cell = comparisonValue(plan, row.id);
                    const value = isPriceRow ? renderPriceForPlan(plan.name, cell.value) : cell.value;
                    return (
                      <td key={plan.id} className="px-4 py-3 align-top leading-6 text-ink">
                        <span className={cell.confirmed || isPriceRow ? "font-medium" : "text-muted"}>
                          {value}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
