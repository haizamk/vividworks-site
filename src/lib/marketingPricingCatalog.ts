import { pricingPlans, type PricingPlan } from "../data/pricing.ts";
import { laravelIdentityApiBase } from "./identityApi.ts";

export type MarketingCatalogPriceKey = "monthly" | "yearly" | "two_years" | "three_years";

export type MarketingCatalogPlan = {
  plan_code: string;
  marketing_id: string;
  display_name: string;
  is_free: boolean;
  prices: Record<MarketingCatalogPriceKey, string | null>;
};

export type MarketingPricingApiPayload = {
  currency: string;
  plans: MarketingCatalogPlan[];
  elite: {
    marketing_id: string;
    display_name: string;
    custom: boolean;
    price_label: string;
    summary: string;
  };
};

function formatRm(amount: string): string {
  const n = Number.parseFloat(amount);
  if (!Number.isFinite(n)) return amount;
  const fixed = Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
  return `RM${fixed}`;
}

function priceNoteFromCatalog(plan: MarketingCatalogPlan): string {
  if (plan.is_free) {
    return "Starter (Free Forever) — harga dari katalog operasi.";
  }
  const parts: string[] = [];
  const { prices } = plan;
  if (prices.yearly) parts.push(`1 tahun: ${formatRm(prices.yearly)}`);
  if (prices.two_years) parts.push(`2 tahun: ${formatRm(prices.two_years)}`);
  if (prices.three_years) parts.push(`3 tahun: ${formatRm(prices.three_years)}`);
  if (parts.length === 0) {
    return "Harga bulanan daripada katalog operasi; tempoh lain akan ditambah di pusat pentadbir.";
  }
  return `${parts.join(" · ")}. Dikemas kini daripada pusat pentadbir.`;
}

function primaryDisplay(plan: MarketingCatalogPlan): { display: string; confirmed: boolean } {
  if (plan.is_free) {
    return { display: "RM0", confirmed: true };
  }
  const monthly = plan.prices.monthly;
  if (monthly && monthly !== "0" && monthly !== "0.00") {
    return { display: `${formatRm(monthly)}/bulan`, confirmed: true };
  }
  return { display: "Harga Akan Diumumkan", confirmed: false };
}

/** Merge live catalog onto static pricing cards (Starter / Grow / Pro + static Elite). */
export function applyMarketingCatalog(base: PricingPlan[], payload: MarketingPricingApiPayload): PricingPlan[] {
  const byMarketingId = new Map(payload.plans.map((p) => [p.marketing_id, p]));

  const merged = base.map((plan) => {
    const catalog = byMarketingId.get(plan.id);
    if (!catalog) {
      if (plan.id === payload.elite.marketing_id) {
        return {
          ...plan,
          name: payload.elite.display_name,
          badge: "Custom",
          price: {
            display: payload.elite.price_label,
            confirmed: true,
            note: payload.elite.summary,
          },
          summary: payload.elite.summary,
          cta: { label: "Hubungi kami", intent: "contact" as const },
        };
      }
      return plan;
    }

    const primary = primaryDisplay(catalog);
    return {
      ...plan,
      name: catalog.display_name,
      nameStatus: "confirmed" as const,
      badge: catalog.is_free ? "Dirancang" : "Dikemas kini",
      price: {
        display: primary.display,
        confirmed: primary.confirmed,
        note: priceNoteFromCatalog(catalog),
      },
      summary: catalog.is_free
        ? plan.summary
        : `${catalog.display_name}: harga komersial diselaraskan dengan katalog operasi.`,
    };
  });

  return merged;
}

function marketingPricingCatalogUrl(): string {
  const apiBase = laravelIdentityApiBase();
  if (apiBase) {
    return `${apiBase}/api/public/marketing-pricing`;
  }
  return "/api/public/marketing-pricing";
}

export async function fetchMarketingPricingCatalog(): Promise<MarketingPricingApiPayload | null> {
  try {
    const response = await fetch(marketingPricingCatalogUrl(), {
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const json = (await response.json()) as { data?: MarketingPricingApiPayload };
    if (!json.data?.plans) return null;
    return json.data;
  } catch {
    return null;
  }
}

export function mergeMarketingPricingPlans(catalog: MarketingPricingApiPayload | null): PricingPlan[] {
  if (!catalog) return pricingPlans;
  return applyMarketingCatalog(pricingPlans, catalog);
}