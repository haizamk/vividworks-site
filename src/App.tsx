import { MarketingPricingProvider } from "./context/MarketingPricingContext.tsx";
import { AppRoutes } from "./routes/AppRoutes.tsx";

export default function App() {
  return (
    <MarketingPricingProvider>
      <AppRoutes />
    </MarketingPricingProvider>
  );
}
