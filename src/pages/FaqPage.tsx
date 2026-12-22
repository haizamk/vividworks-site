import { MessageCircle, MessageSquare, Sparkles } from "lucide-react";
import { faqs } from "../data/faqs.ts";
import { breadcrumbNode, faqNodes, graph, organizationNodes } from "../lib/schema.ts";
import { Accordion } from "../components/ui/Accordion.tsx";
import { Button } from "../components/ui/Button.tsx";
import { Seo } from "../components/seo/Seo.tsx";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";

const description = "Jawapan tentang coding, pakej Starter, suntingan, telefon bimbit, domain, naik taraf dan pembina website AI GOSME.";
export default function FaqPage() {
  return <div className="gosme-marketing-page"><Seo title="Soalan Lazim" description={description} path="/faq" jsonLd={graph([...organizationNodes("/faq"), ...faqNodes("/faq"), breadcrumbNode([{ name: "Utama", path: "/" }, { name: "Soalan Lazim", path: "/faq" }])])}/>
    <header className="gosme-page-hero gosme-page-hero-faq"><div className="gosme-page-hero-orb gosme-page-hero-orb-a"/><div className="gosme-page-hero-inner"><span className="gosme-eyebrow"><Sparkles size={14}/> PUSAT BANTUAN GOSME</span><h1>Soalan <span>Lazim</span></h1><p>Jawapan kepada perkara yang paling kerap ditanya tentang GOSME.</p><div className="gosme-help-bubbles"><span><MessageCircle size={29}/></span><i><MessageSquare size={23}/></i></div></div></header>
    <section className="gosme-marketing-light-section gosme-secondary-section"><div className="gosme-marketing-container gosme-faq-layout"><div className="gosme-secondary-intro"><span className="gosme-eyebrow"><Sparkles size={13}/> BANTUAN & PANDUAN</span><h2>Ada soalan?<br/><span>Kami bantu jelaskan.</span></h2><p>Semak jawapan ringkas di bawah. Jika perlukan penjelasan lanjut, hubungi pasukan GOSME.</p><div className="gosme-help-bubbles gosme-help-bubbles-small"><span>?</span><i>•••</i></div><Button href="/contact" variant="gosme" shape="full">Hubungi Kami</Button></div><div className="gosme-faq-accordion"><Accordion items={[...faqs]} tone="gosme"/></div></div></section>
    <FinalCtaSection/>
  </div>;
}
