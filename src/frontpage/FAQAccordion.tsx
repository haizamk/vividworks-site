import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { frontpageFaqs } from "./content.ts";

export function FAQAccordion() {
  const [openId, setOpenId] = useState<string | null>(frontpageFaqs[0].id);
  return (
    <section id="faq" aria-labelledby="faq-tajuk" className="gosme-faq-section">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[.75fr_1.25fr] lg:px-8 lg:py-24">
        <div>
          <span className="gosme-section-kicker"><HelpCircle size={14} /> PUSAT BANTUAN GOSME</span>
          <h2 id="faq-tajuk" className="gosme-section-title text-left">Soalan Lazim (FAQ)</h2>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">Jawapan kepada soalan yang paling kerap ditanya.</p>
          <div className="gosme-faq-bubble" aria-hidden="true"><span>?</span><i>•••</i></div>
        </div>
        <div className="gosme-faq-list">
          {frontpageFaqs.slice(0, 5).map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <article className={`gosme-faq-item ${isOpen ? "is-open" : ""}`} key={item.id}>
                <h3><button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpenId(isOpen ? null : item.id)}>{item.question}<ChevronDown size={18} /></button></h3>
                {isOpen ? <div id={panelId} className="gosme-faq-answer">{item.answer}</div> : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
