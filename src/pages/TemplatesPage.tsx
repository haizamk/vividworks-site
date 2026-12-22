import { ArrowRight, Sparkles } from "lucide-react";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { TemplateGallery } from "../components/templates/TemplateGallery.tsx";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";

const description = "Koleksi templat GOSME untuk perniagaan Malaysia — responsif, pantas dan sedia disesuaikan tanpa kod.";
export default function TemplatesPage() {
  return <div className="gosme-marketing-page"><Seo title="Templat Website GOSME" description={description} path="/templates" jsonLd={graph([...organizationNodes("/templates"), breadcrumbNode([{ name: "Utama", path: "/" }, { name: "Template", path: "/templates" }])])}/>
    <header className="gosme-page-hero gosme-page-hero-templates"><div className="gosme-page-hero-orb gosme-page-hero-orb-a"/><div className="gosme-page-hero-orb gosme-page-hero-orb-b"/><div className="gosme-page-hero-inner"><span className="gosme-eyebrow"><Sparkles size={14}/> REKA BENTUK UNTUK PELBAGAI INDUSTRI</span><h1>Templat <span>Pilihan</span></h1><p>Pelbagai gaya reka bentuk untuk perniagaan anda. Pilih inspirasi yang paling sesuai dan mulakan dengan lebih pantas.</p><a className="gosme-template-hero-link" href="#galeri-templat">Teroka templat <ArrowRight size={16}/></a></div></header>
    <section id="galeri-templat" className="gosme-marketing-light-section gosme-template-page-section"><div className="gosme-marketing-container"><div className="gosme-template-page-intro"><span className="gosme-eyebrow"><Sparkles size={13}/> GALERI REKA BENTUK</span><h2>Mulakan dengan asas yang tepat.</h2><p>Setiap templat boleh dijadikan titik mula untuk kandungan dan identiti perniagaan anda.</p></div><div className="gosme-template-gallery"><TemplateGallery/></div></div></section><FinalCtaSection/>
  </div>;
}
