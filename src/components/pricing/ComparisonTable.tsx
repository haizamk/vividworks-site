import { useId } from "react";
import { Check, Minus } from "lucide-react";
import { comparisonRows, comparisonValue } from "../../data/pricing.ts";
import { planPrice, type BillingCycle } from "../../data/billingCycles.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";

export function ComparisonTable({ cycle = "triennial" }: { cycle?: BillingCycle }) {
  const { plans } = useMarketingPricing();
  const captionId = useId();
  const visiblePlans = plans.filter((plan) =>
    ["free", "starter", "professional", "business"].includes(plan.id),
  );
  const rows = comparisonRows.filter((row) => row.id !== "nameStatus");

  return (
    <div className="gosme-comparison-wrap">
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className="gosme-comparison-scroll"
      >
        <table className="gosme-comparison-table gosme-comparison-table-sticky">
          <caption id={captionId} className="sr-only">
            Perbandingan ciri pakej Starter, Grow, Pro dan Elite GOSME mengikut tempoh bil.
          </caption>
          <thead>
            <tr>
              <th scope="col" className="gosme-sticky-col">Ciri &amp; kapasiti</th>
              {visiblePlans.map((plan) => (
                <th scope="col" key={plan.id}>
                  <span>{plan.name}</span>
                  {plan.name.toLowerCase().includes("grow") ? <small>Paling popular</small> : null}
                  {plan.id === "business" ? <small>Custom</small> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row" className="gosme-sticky-col">{row.label}</th>
                {visiblePlans.map((plan) => {
                  const cell = comparisonValue(plan, row.id);
                  const price = row.id === "price" ? planPrice(plan.name, cycle) : null;
                  if (row.id === "price") {
                    return (
                      <td key={plan.id}>
                        <strong>
                          {price
                            ? `${price.display}${plan.id === "free" ? " / selamanya" : " / bln"}`
                            : plan.price.display}
                        </strong>
                      </td>
                    );
                  }
                  return (
                    <td key={plan.id} className={cell.confirmed ? undefined : "gosme-cell-excluded"}>
                      {cell.confirmed ? (
                        <span>
                          <Check size={15} aria-hidden="true" />
                          <span>{cell.value}</span>
                        </span>
                      ) : (
                        <span>
                          <Minus size={15} aria-hidden="true" />
                          <span>{cell.value}</span>
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
