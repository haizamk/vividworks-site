import { Check, Minus } from "lucide-react";
import { comparisonRows, comparisonValue } from "../../data/pricing.ts";
import { planPrice, type BillingCycle } from "../../data/billingCycles.ts";
import { useMarketingPricing } from "../../context/MarketingPricingContext.tsx";

export function ComparisonTable({ cycle = "triennial" }: { cycle?: BillingCycle }) {
  const { plans } = useMarketingPricing();
  const visiblePlans = plans.filter((plan) => ["free", "starter", "professional"].includes(plan.id));
  const rows = comparisonRows.filter((row) => row.id !== "nameStatus");
  return <div className="gosme-comparison-wrap">
    <div className="overflow-x-auto"><table className="gosme-comparison-table"><caption className="sr-only">Perbandingan ciri pakej GOSME mengikut tempoh bil.</caption><thead><tr><th scope="col">Ciri & kapasiti</th>{visiblePlans.map((plan) => <th scope="col" key={plan.id}><span>{plan.name}</span>{plan.name.toLowerCase().includes("grow") ? <small>Paling popular</small> : null}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}><th scope="row">{row.label}</th>{visiblePlans.map((plan) => { const cell = comparisonValue(plan, row.id); const price = row.id === "price" ? planPrice(plan.name, cycle) : null; return <td key={plan.id}>{price ? <strong>{price.display}{plan.name.toLowerCase().includes("starter") ? " / selamanya" : " / bln"}</strong> : cell.value ? <span><Check size={15}/>{cell.value}</span> : <Minus size={15}/>}</td>; })}</tr>)}</tbody></table></div>
  </div>;
}
