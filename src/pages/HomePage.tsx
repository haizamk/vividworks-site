import { site } from "../data/site.ts";
import { faqNodes, graph, organizationNodes } from "../lib/schema.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { FAQAccordion } from "../frontpage/FAQAccordion.tsx";
import { FeaturesSection } from "../frontpage/FeaturesSection.tsx";
import { GosmeSuiteSpotlightBanner } from "../frontpage/GosmeSuiteSpotlightBanner.tsx";
import { HeroSection } from "../frontpage/HeroSection.tsx";
import { PricingSection } from "../frontpage/PricingSection.tsx";
import { TemplateShowcaseSection } from "../frontpage/TemplateShowcaseSection.tsx";
import { WorkflowSection } from "../frontpage/WorkflowSection.tsx";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";

const description = site.description;

export function HomePage() {
  return (
    <div className="gosme-home">
      <Seo
        title="Bina Website Profesional dengan AI · GOSME"
        description={description}
        path="/"
        jsonLd={graph([...organizationNodes("/"), ...faqNodes("/")])}
      />
      <HeroSection />
      <FeaturesSection />
      <WorkflowSection />
      <TemplateShowcaseSection />
      <GosmeSuiteSpotlightBanner />
      <PricingSection />
      <FAQAccordion />
      <FinalCtaSection />
    </div>
  );
}
