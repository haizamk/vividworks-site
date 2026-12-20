import { BadgeCheck } from "lucide-react";
import { smeReviews } from "./content.ts";

export function ReviewsSection() {
  const col1 = [smeReviews[0], smeReviews[3]];
  const col2 = [smeReviews[1], smeReviews[4]];
  const col3 = [smeReviews[2], smeReviews[5]];

  return (
    <section aria-labelledby="ulasan-tajuk" className="border-t border-hairline-grey bg-gallery-white py-20 sm:py-28">
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        {/* Whimsical-inspired eyebrow + oversized headline + staggered 3-column review wall */}
        <div className="max-w-3xl">
          <p className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">
            Direka untuk usahawan Malaysia
          </p>
          <h2
            id="ulasan-tajuk"
            className="mt-4 text-[2.25rem] leading-[1.04] font-semibold tracking-[-0.04em] text-studio-ink sm:text-[3.25rem]"
          >
            Bisnes tempatan berkembang di sini.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-[1.55] text-soft-graphite sm:text-base">
            Usahawan, klinik, kafe dan firma servis membina laman web rasmi mereka bersama GOSME.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {[col1, col2, col3].map((column, colIdx) => (
            <div
              key={colIdx}
              className={`flex flex-col gap-5 ${colIdx === 1 ? "md:mt-8" : colIdx === 2 ? "md:-mt-4" : ""}`}
            >
              {column.map((review) => {
                const initials = review.name
                  .split(" ")
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("");
                return (
                  <article
                    key={review.handle}
                    className="border border-hairline-grey bg-gallery-white p-5 transition-colors duration-200 hover:border-studio-ink/30"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-studio-ink text-xs font-semibold text-gallery-white"
                        aria-hidden="true"
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-sm font-semibold text-studio-ink">{review.name}</p>
                          <BadgeCheck size={14} className="shrink-0 text-gosme" aria-hidden="true" />
                        </div>
                        <p className="truncate font-mono text-[11px] text-soft-graphite">
                          {review.handle} · {review.role}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-sm leading-[1.6] text-studio-ink/90">{review.quote}</p>
                  </article>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
