import { Seo } from "../components/seo/Seo.tsx";
import { ServisLokaStorefront } from "../commerce/servisLoka/ServisLokaStorefront.tsx";
import {
  DEMO_SERVISLOKA_BUSINESS,
  DEMO_SERVISLOKA_PACKAGES,
  DEMO_SERVISLOKA_SLOTS,
} from "../commerce/servisLoka/demoServisLokaData.ts";

export default function ServisLokaDemoPage() {
  return (
    <>
      <Seo
        title="ServisLoka v1.0 — Demo Tempahan Servis Aircond & Pembaikan · GOSME Suite"
        description="Cuba demo sistem tempahan servis aircond & pembaikan ServisLoka v1.0 dengan slot masa berkapisiti, mod pengesahan hibrid, sebut harga pembaikan, tracking unik dan WhatsApp Pilihan 3 + BYO Fonnte."
        path="/servisloka-demo"
      />
      <ServisLokaStorefront
        mode="demo"
        slug="servisloka-demo"
        business={DEMO_SERVISLOKA_BUSINESS}
        packages={DEMO_SERVISLOKA_PACKAGES}
        slots={DEMO_SERVISLOKA_SLOTS}
        showPreviewBanner
      />
    </>
  );
}
