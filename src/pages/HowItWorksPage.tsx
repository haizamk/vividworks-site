import { ArrowRight, FileText, Globe2, Palette, Sparkles, WandSparkles } from "lucide-react";
import { steps, workflowNote } from "../data/content.ts";
import { breadcrumbNode, graph, organizationNodes } from "../lib/schema.ts";
import { Seo } from "../components/seo/Seo.tsx";
import { FinalCtaSection } from "../frontpage/FinalCtaSection.tsx";

const description = "Kenali aliran kerja GOSME: ceritakan perniagaan, jana reka bentuk, sesuaikan kandungan dan semak sebelum terbit.";
const icons = [FileText, Sparkles, Palette, Globe2];
export default function HowItWorksPage() {
  return <div className="gosme-marketing-page"><Seo title="Cara Kerja" description={description} path="/how-it-works" jsonLd={graph([...organizationNodes("/how-it-works"), breadcrumbNode([{ name: "Utama", path: "/" }, { name: "Cara Kerja", path: "/how-it-works" }])])}/>
    <header className="gosme-page-hero gosme-page-hero-work"><div className="gosme-page-hero-orb gosme-page-hero-orb-a"/><div className="gosme-page-hero-orb gosme-page-hero-orb-b"/><div className="gosme-page-hero-inner"><span className="gosme-eyebrow"><WandSparkles size={14}/> MUDAH, TERATUR, TANPA CODING</span><h1>Cara <span>Berfungsi</span></h1><p>Daripada maklumat perniagaan kepada website yang sedia disesuaikan.</p></div></header>
    <section className="gosme-work-detail-section"><div className="gosme-marketing-container"><div className="gosme-work-step-grid">{steps.map((step,index)=>{const Icon=icons[index] ?? Sparkles;return <article className={`gosme-work-detail-card gosme-work-tone-${index+1}`} key={step.id}><div className="gosme-work-detail-top"><span>{step.step}</span><i><Icon size={25}/></i></div><h2>{step.title}</h2><p>{step.description}</p>{index<steps.length-1?<span className="gosme-work-arrow"><ArrowRight size={22}/></span>:null}</article>;})}</div>
      <div className="gosme-work-note"><span className="gosme-eyebrow"><Sparkles size={13}/> STATUS PLATFORM</span><h2>Aliran kerja yang jelas dari mula hingga terbit.</h2><p>{workflowNote}</p><p className="gosme-work-note-small">Paparan ini menerangkan aliran produk. Ketersediaan setiap fungsi bergantung pada status pelancaran platform.</p></div>
    </div></section><FinalCtaSection/></div>;
}
