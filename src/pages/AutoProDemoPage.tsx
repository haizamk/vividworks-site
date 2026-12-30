import { Seo } from "../components/seo/Seo.tsx";
import { AutoProStorefront } from "../commerce/autoPro/AutoProStorefront.tsx";
import {
  DEMO_AUTOPRO_CATEGORIES,
  DEMO_AUTOPRO_PACKAGES,
  DEMO_AUTOPRO_SLOTS,
  DEMO_AUTOPRO_WORKSHOP,
} from "../commerce/autoPro/demoAutoProData.ts";

export default function AutoProDemoPage() {
  return (
    <>
      <Seo
        title="AutoPro Garage v1.0 — Demo Tempahan Servis & Pembaikan Kereta · GOSME Suite"
        description="Cuba demo sistem bengkel kereta AutoPro Garage v1.0 lengkap dengan tempahan hibrid, profil pelbagai kenderaan, pengurusan mekanik & work bay, sebut harga berversi, semakan plat PDPA-safe dan WhatsApp hibrid."
        path="/autopro-demo"
      />
      <AutoProStorefront
        mode="demo"
        slug="autopro-demo"
        workshop={DEMO_AUTOPRO_WORKSHOP}
        categories={DEMO_AUTOPRO_CATEGORIES}
        packages={DEMO_AUTOPRO_PACKAGES}
        slots={DEMO_AUTOPRO_SLOTS}
        showPreviewBanner
      />
    </>
  );
}
