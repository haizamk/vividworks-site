import { SajianModenStorefront } from "../commerce/sajianModen/SajianModenStorefront.tsx";
import {
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
  DEMO_RESTAURANT_CONFIG,
} from "../commerce/sajianModen/demoRestaurantData.ts";

export default function SajianDemoPage() {
  return (
    <SajianModenStorefront
      mode="demo"
      slug="dapur-sajian"
      store={DEMO_RESTAURANT_CONFIG}
      categories={DEMO_MENU_CATEGORIES}
      products={DEMO_MENU_ITEMS}
      showPreviewBanner
    />
  );
}
