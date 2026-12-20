import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cx } from "../lib/cx.ts";
import { frontpageFaqs } from "./content.ts";

export function FAQAccordion() {
  const [openId, setOpenId] = useState<string | null>(frontpageFaqs[0].id);

  return (
    <section
      id="faq"
      aria-labelledby="faq-tajuk"
      className="scroll-mt-20 bg-studio-ink py-20 text-gallery-white sm:py-28"
    >
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        {/* REKKI-inspired technical dark header */}
        <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-white/70 uppercase">
          <span className="size-2 rounded-full bg-white/80" aria-hidden="true" />
          Sokongan GOSME
        </div>

        <h2
          id="faq-tajuk"
          className="mt-4 text-[2.25rem] leading-[1.05] font-semibold tracking-[-0.04em] text-gallery-white sm:text-[3.5rem]"
        >
          Soalan lazim
        </h2>

        {/* Column headers */}
        <div className="mt-10 hidden grid-cols-12 border-b border-white/15 pb-3 font-mono text-[11px] tracking-[0.08em] text-white/55 uppercase md:grid">
          <div className="col-span-4 flex items-center gap-2">
            <span className="size-2 rounded-full bg-white/40" aria-hidden="true" />
            Kategori
          </div>
          <div className="col-span-8">Soalan</div>
        </div>

        {/* REKKI-inspired 2-column interactive accordion rows */}
        <div className="divide-y divide-white/15 border-b border-white/15">
          {frontpageFaqs.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className={cx(
                    "grid w-full cursor-pointer grid-cols-1 gap-2 px-3 py-4 text-left transition-colors duration-150 md:grid-cols-12 md:items-center md:px-4",
                    isOpen ? "bg-gosme-accent text-gallery-white" : "hover:bg-white/5",
                  )}
                >
                  <span className="flex items-center gap-2.5 font-mono text-[11px] tracking-[0.06em] uppercase md:col-span-4">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: isOpen ? "#FFFFFF" : item.color }}
                      aria-hidden="true"
                    />
                    {item.category}
                  </span>

                  <span className="flex items-center justify-between gap-4 font-mono text-xs tracking-[0.03em] uppercase sm:text-[13px] md:col-span-8">
                    <span>{item.question}</span>
                    {isOpen ? (
                      <Minus size={15} className="shrink-0" aria-hidden="true" />
                    ) : (
                      <Plus size={15} className="shrink-0 opacity-70" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {isOpen ? (
                  <div
                    id={panelId}
                    className="grid grid-cols-1 bg-[#0B1809] px-3 py-6 md:grid-cols-12 md:px-4"
                  >
                    <div className="hidden md:col-span-4 md:block" />
                    <p className="text-sm leading-[1.65] text-white/85 sm:text-[15px] md:col-span-8">
                      {item.answer}
                    </p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
