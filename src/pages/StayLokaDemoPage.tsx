import { Seo } from "../components/seo/Seo.tsx";
import { StayLokaStorefront } from "../commerce/stayLoka/StayLokaStorefront.tsx";
import {
  DEMO_STAYLOKA_PROPERTY,
  DEMO_STAYLOKA_UNITS,
} from "../commerce/stayLoka/demoStayLokaData.ts";

export default function StayLokaDemoPage() {
  return (
    <>
      <Seo
        title="StayLoka v1.0 — Demo Tempahan Homestay & Chalet · GOSME Suite"
        description="Cuba demo sistem tempahan homestay & chalet StayLoka v1.0 dengan kalendar ketersediaan, pengiraan harga malam automatik, deposit FPX peratusan dan WhatsApp Google Maps."
        path="/stayloka-demo"
      />
      <StayLokaStorefront
        mode="demo"
        slug="stayloka-demo"
        property={DEMO_STAYLOKA_PROPERTY}
        units={DEMO_STAYLOKA_UNITS}
        showPreviewBanner
      />
    </>
  );
}
