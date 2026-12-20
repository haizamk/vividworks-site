import { Globe, LayoutGrid, SlidersHorizontal, Sparkles } from "lucide-react";
import { featurePillars } from "./content.ts";

const pillarIcons = {
  ai: Sparkles,
  templates: LayoutGrid,
  editor: SlidersHorizontal,
  domain: Globe,
} as const;

export function FeaturesSection() {
  return (
    <section
      id="ciri"
      aria-labelledby="ciri-tajuk"
      className="scroll-mt-20 border-t border-hairline-grey bg-[#F7F8F7] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="ciri-tajuk"
            className="text-[2rem] leading-[1.08] font-semibold tracking-[-0.04em] sm:text-[3rem]"
          >
            <span className="block text-studio-ink">Reka dan terbit di satu tempat.</span>
            <span className="block text-soft-graphite/65">Tiada lagi proses lambat &amp; rumit.</span>
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-[1.55] text-soft-graphite sm:text-base">
            GOSME ialah <strong className="font-semibold text-studio-ink">pembina laman web dipacu AI</strong> yang
            dibina khusus sekitar <strong className="font-semibold text-studio-ink">keperluan PKS Malaysia</strong> —
            daripada janaan pertama hingga terbitan langsung.
          </p>
        </div>

        {/* Pencil-inspired thin bordered 5-cell horizontal capability row */}
        <div className="mt-12 grid grid-cols-1 border border-studio-ink/20 bg-gallery-white sm:grid-cols-2 lg:grid-cols-5">
          {featurePillars.map((pillar, idx) => {
            const Icon = pillar.id === "more" ? null : pillarIcons[pillar.id];
            const isLast = idx === featurePillars.length - 1;
            return (
              <div
                key={pillar.id}
                className={`flex min-h-[140px] flex-col items-center justify-center px-5 py-7 text-center transition-colors duration-200 hover:bg-mist-grey/35 ${
                  !isLast ? "border-b border-studio-ink/15 lg:border-r lg:border-b-0" : ""
                }`}
              >
                {Icon ? (
                  <Icon size={24} strokeWidth={1.75} className="text-studio-ink" aria-hidden="true" />
                ) : null}
                <p className="mt-3 text-sm font-semibold tracking-[-0.015em] text-studio-ink">{pillar.label}</p>
                <p className="mt-1 text-xs text-soft-graphite">{pillar.note}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
