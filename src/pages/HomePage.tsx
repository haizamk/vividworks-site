import { site } from "../data/site.ts";
import { faqNodes, graph, organizationNodes } from "../lib/schema.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { BentoSection } from "../frontpage/BentoSection.tsx";
import { FAQAccordion } from "../frontpage/FAQAccordion.tsx";
import { FeaturesSection } from "../frontpage/FeaturesSection.tsx";
import { HeroSection } from "../frontpage/HeroSection.tsx";
import { PricingSection } from "../frontpage/PricingSection.tsx";
import { ReviewsSection } from "../frontpage/ReviewsSection.tsx";
import { SocialProofSection } from "../frontpage/SocialProofSection.tsx";
import { StatisticsSection } from "../frontpage/StatisticsSection.tsx";

const description = site.description;

export function HomePage() {
  return (
    <>
      <Seo
        title="Bina Website Profesional dengan AI · GOSME"
        description={description}
        path="/"
        jsonLd={graph([...organizationNodes("/"), ...faqNodes("/")])}
      />
      <HeroSection />
      <SocialProofSection />
      <FeaturesSection />
      <BentoSection />
      <StatisticsSection />
      <ReviewsSection />
      <PricingSection />
      <FAQAccordion />
    </>
  );
}
