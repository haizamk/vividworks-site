import { ArrowRight, FileText, Globe2, Sparkles } from "lucide-react";

const steps = [
  { icon: FileText, number: "01", title: "Isi Maklumat Perniagaan", text: "Masukkan nama, maklumat penting dan produk atau perkhidmatan anda.", tone: "mint" },
  { icon: Sparkles, number: "02", title: "AI Jana Website", text: "AI menyusun kandungan ke dalam template dan gaya pilihan anda.", tone: "violet" },
  { icon: Globe2, number: "03", title: "Sunting & Terbit Website", text: "Semak hasil, buat suntingan dan terbitkan website anda.", tone: "blue" },
];

export function WorkflowSection() {
  return (
    <section className="gosme-workflow-section" aria-labelledby="workflow-title">
      <div className="mx-auto max-w-[1160px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="text-center">
          <span className="gosme-section-kicker">MUDAH, TERATUR, TANPA CODING</span>
          <h2 id="workflow-title" className="gosme-section-title">Cara Berfungsi</h2>
          <p className="gosme-section-subtitle">Hanya 3 langkah mudah untuk membawa perniagaan anda ke atas talian.</p>
        </div>
        <div className="mt-12 grid items-center gap-5 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          {steps.map(({ icon: Icon, number, title, text, tone }, index) => (
            <div key={number} className="contents">
              <article className={`gosme-step-card gosme-step-${tone}`}>
                <div className="flex items-center justify-between"><span className="gosme-step-number">{number}</span><span className="gosme-step-icon"><Icon size={28} /></span></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
              {index < steps.length - 1 ? <div className="gosme-step-connector" aria-hidden="true"><ArrowRight size={23} /></div> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
