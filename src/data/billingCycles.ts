export type BillingCycle = "monthly" | "yearly" | "biennial" | "triennial";

export const BILLING_CYCLES: ReadonlyArray<{
  id: BillingCycle;
  label: string;
  months: number;
  badge?: string;
}> = [
  { id: "monthly", label: "Bulanan", months: 1 },
  { id: "yearly", label: "Tahunan", months: 12, badge: "Jimat" },
  { id: "biennial", label: "Dwi Tahun", months: 24, badge: "Popular" },
  { id: "triennial", label: "3 Tahun", months: 36, badge: "Nilai terbaik" },
];

export const FIXED_LUMPSUM_PRICES: Record<"grow" | "pro", Record<BillingCycle, number>> = {
  grow: { monthly: 49.9, yearly: 500, biennial: 900, triennial: 1100 },
  pro: { monthly: 99.9, yearly: 1000, biennial: 1900, triennial: 2300 },
};

export function formatRinggit(amount: number): string {
  return Number.isInteger(amount) ? `RM${amount}` : `RM${amount.toFixed(2)}`;
}

export function planPrice(planName: string, cycle: BillingCycle) {
  const name = planName.toLowerCase();
  if (name.includes("starter")) return { display: "RM0", total: 0, perMonth: 0, savings: 0, note: "Percuma selamanya" };
  const key = name.includes("grow") ? "grow" : name.includes("pro") ? "pro" : null;
  if (!key) return null;
  const values = FIXED_LUMPSUM_PRICES[key];
  const total = values[cycle];
  const months = BILLING_CYCLES.find((item) => item.id === cycle)?.months ?? 36;
  const perMonth = cycle === "monthly" ? total : Math.round((total / months) * 100) / 100;
  const savings = cycle === "monthly" ? 0 : Math.round((values.monthly * months - total) * 100) / 100;
  return {
    display: formatRinggit(perMonth),
    total,
    perMonth,
    savings,
    note: cycle === "monthly"
      ? "Bayaran bulanan."
      : `Bayaran sekali ${formatRinggit(total)} untuk ${months} bulan · Jimat ${formatRinggit(savings)}${cycle === "triennial" ? " · Nilai terbaik" : ""}`,
  };
}
