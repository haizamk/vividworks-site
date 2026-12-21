import { useState } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { futureTarget } from "../lib/actions.ts";
import { cx } from "../lib/cx.ts";
import { heroShowcaseProjects } from "./content.ts";

export function HeroSection() {
  const start = futureTarget("bina-website");
  const [activeIndex, setActiveIndex] = useState(1);

  return (
    <section id="utama" aria-labelledby="hero-tajuk" className="bg-gallery-white pt-12 pb-20 sm:pt-20 sm:pb-28">
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        {/* Centered Deserve Studio editorial header */}
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-hairline-grey bg-gallery-white px-3.5 py-1.5 text-xs font-medium text-studio-ink">
            <Sparkles size={13} className="text-gosme" aria-hidden="true" />
            Pembina Laman Web AI · PKS Malaysia
          </span>

          <h1
            id="hero-tajuk"
            className="mt-6 text-[2.25rem] leading-[1.08] font-semibold tracking-[-0.04em] text-studio-ink sm:text-[3.25rem]"
          >
            Kami jadikan laman web anda siap dalam kurang 5 minit.
          </h1>

          <p className="mt-4 max-w-xl text-[15px] leading-[1.55] tracking-[-0.015em] text-soft-graphite sm:text-base">
            Terangkan perniagaan anda kepada AI, pilih daripada 20 templat industri Malaysia, dan terbitkan terus ke{" "}
            <span className="font-medium text-studio-ink">gosme.my</span> tanpa menulis sebarang kod.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {start.external ? (
              <a
                href={start.href}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-studio-ink px-6 py-2.5 text-sm font-medium text-gallery-white transition-opacity duration-200 hover:opacity-90"
              >
                Bina Website Percuma
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            ) : (
              <Link
                to={start.href}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-studio-ink px-6 py-2.5 text-sm font-medium text-gallery-white transition-opacity duration-200 hover:opacity-90"
              >
                Bina Website Percuma
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            )}

            <Link
              to="/templates"
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline-grey bg-gallery-white px-5 py-2.5 text-sm font-medium text-studio-ink transition-colors duration-200 hover:bg-mist-grey/60"
            >
              Lihat 20 Templat
            </Link>
          </div>
        </div>
      </div>

      {/* Broad 3-column sharp-cornered (0px) project rail — Deserve Studio signature */}
      <div className="mx-auto mt-14 max-w-[1440px] px-4 sm:mt-16 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-12 md:items-start">
          {heroShowcaseProjects.map((project, index) => {
            const isCenter = index === activeIndex;
            return (
              <article
                key={project.id}
                onMouseEnter={() => setActiveIndex(index)}
                className={cx(
                  "group transition-opacity duration-200",
                  index === 1 ? "md:col-span-6" : "md:col-span-3",
                  isCenter ? "opacity-100" : "opacity-85 hover:opacity-100",
                )}
              >
                <div className="overflow-hidden border border-hairline-grey bg-mist-grey/30">
                  <img
                    src={project.image}
                    alt={`Pratonton laman web ${project.title} (${project.category})`}
                    width={960}
                    height={600}
                    loading={index === 1 ? "eager" : "lazy"}
                    className="aspect-[16/10] w-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.015]"
                  />
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-7 shrink-0 place-items-center text-[11px] font-semibold text-gallery-white"
                      style={{ backgroundColor: project.accent }}
                      aria-hidden="true"
                    >
                      {project.initials}
                    </span>
                    <div className="leading-tight">
                      <p className="text-[13px] font-semibold text-studio-ink">{project.title}</p>
                      <p className="font-mono text-[11px] text-soft-graphite">{project.domain}</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-hairline-grey px-2.5 py-0.5 text-[11px] font-medium text-soft-graphite">
                    {project.category}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
