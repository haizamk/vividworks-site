import { KedaiModenStorefront } from "../commerce/kedaiModen/KedaiModenStorefront.tsx";
import {
  DEMO_CATEGORIES,
  DEMO_PRODUCTS,
  DEMO_STORE_CONFIG,
} from "../commerce/kedaiModen/demoStoreData.ts";

export default function KedaiDemoPage() {
  return (
    <KedaiModenStorefront
      mode="demo"
      slug="kedai-segar"
      store={DEMO_STORE_CONFIG}
      categories={DEMO_CATEGORIES}
      products={DEMO_PRODUCTS}
      showPreviewBanner
    />
  );
}
