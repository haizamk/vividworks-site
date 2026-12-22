import { ArrowUpRight, Blocks, MousePointer2, Sparkles } from "lucide-react";

const features = [
  { icon: Sparkles, title: "AI Builder", text: "Hasilkan website berdasarkan maklumat perniagaan, produk dan perkhidmatan anda." },
  { icon: MousePointer2, title: "Visual Editor", text: "Sunting teks, gambar dan susun atur menggunakan editor visual yang mudah." },
  { icon: Blocks, title: "Template Profesional", text: "Pilih reka bentuk responsif yang disediakan untuk pelbagai jenis perniagaan." },
];

export function FeaturesSection() {
  return (
    <section id="ciri" aria-labelledby="ciri-tajuk" className="gosme-features-section">
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="gosme-section-kicker">DIBINA UNTUK USAHAWAN MALAYSIA</span>
          <h2 id="ciri-tajuk" className="gosme-section-title">Ciri Utama</h2>
          <p className="gosme-section-subtitle">Bina, sunting dan terbit website dengan mudah.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, index) => (
            <article key={title} className={`gosme-feature-card gosme-feature-card-${index + 1}`}>
              <div className="gosme-feature-icon"><Icon size={25} strokeWidth={2.1} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="gosme-feature-arrow"><ArrowUpRight size={17} /></span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
