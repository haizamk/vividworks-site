import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { templates } from "../data/templates.ts";

const featuredIds = ["sajian-signature", "retail-avenue", "maison-elegance", "prestige-advisory"];
const labels: Record<string, string> = {
  "sajian-signature": "Makanan & Minuman",
  "retail-avenue": "Kedai & Runcit",
  "maison-elegance": "Fesyen & Kecantikan",
  "prestige-advisory": "Servis Profesional",
};

export function TemplateShowcaseSection() {
  const featured = featuredIds.map((id) => templates.find((template) => template.id === id)).filter(Boolean);
  return (
    <section id="template" className="gosme-template-section" aria-labelledby="template-title">
      <div className="mx-auto max-w-[1240px] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <span className="gosme-section-kicker"><Sparkles size={13} /> REKA BENTUK UNTUK PELBAGAI INDUSTRI</span>
          <h2 id="template-title" className="gosme-section-title">Template Pilihan</h2>
          <p className="gosme-section-subtitle">Pelbagai gaya reka bentuk untuk perniagaan anda.</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {featured.map((template) => template ? (
            <Link to="/templates" key={template.id} className="gosme-template-card">
              <div className="gosme-template-image-wrap"><img src={template.image} alt={template.alt} loading="lazy" /></div>
              <div className="gosme-template-meta"><span>{labels[template.id] ?? template.category}</span><ArrowRight size={16} /></div>
              <h3>{template.name}</h3>
              <p>{template.description}</p>
            </Link>
          ) : null)}
        </div>
        <div className="mt-9 text-center"><Link to="/templates" className="gosme-outline-button">Lihat Semua Template <ArrowRight size={16} /></Link></div>
      </div>
    </section>
  );
}
