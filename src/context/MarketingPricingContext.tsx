import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { pricingPlans, type PricingPlan } from "../data/pricing.ts";
import { fetchMarketingPricingCatalog, mergeMarketingPricingPlans } from "../lib/marketingPricingCatalog.ts";

type MarketingPricingContextValue = {
  plans: PricingPlan[];
  loading: boolean;
  synced: boolean;
};

const MarketingPricingContext = createContext<MarketingPricingContextValue>({
  plans: pricingPlans,
  loading: true,
  synced: false,
});

export function MarketingPricingProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<PricingPlan[]>(pricingPlans);
  const [loading, setLoading] = useState(true);
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchMarketingPricingCatalog().then((catalog) => {
      if (cancelled) return;
      if (catalog) {
        setPlans(mergeMarketingPricingPlans(catalog));
        setSynced(true);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ plans, loading, synced }), [plans, loading, synced]);

  return <MarketingPricingContext.Provider value={value}>{children}</MarketingPricingContext.Provider>;
}

export function useMarketingPricing(): MarketingPricingContextValue {
  return useContext(MarketingPricingContext);
}