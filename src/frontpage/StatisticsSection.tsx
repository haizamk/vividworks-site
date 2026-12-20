import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { futureTarget } from "../lib/actions.ts";
import { platformStats } from "./content.ts";

const chartBars = [
  { month: "Jul", value: 42 },
  { month: "Ogo", value: 58 },
  { month: "Sep", value: 66 },
  { month: "Okt", value: 78 },
  { month: "Nov", value: 86 },
  { month: "Dis", value: 96 },
] as const;

export function StatisticsSection() {
  const start = futureTarget("bina-website");

  return (
    <section
      aria-labelledby="statistik-tajuk"
      className="border-t border-hairline-grey bg-[#F7F8F7] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Miter-inspired left editorial pitch */}
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] tracking-[0.08em] text-soft-graphite uppercase">
              Platform Laman Web PKS Malaysia
            </p>

            <h2
              id="statistik-tajuk"
              className="mt-4 text-[2.25rem] leading-[1.06] font-semibold tracking-[-0.04em] text-studio-ink sm:text-[3rem]"
            >
              Lancar dengan penuh yakin.
            </h2>

            <p className="mt-4 max-w-md text-[15px] leading-[1.55] text-soft-graphite sm:text-base">
              Bagaimana usahawan moden di Malaysia membina, mengemas kini dan menerbitkan laman web rasmi mereka tanpa
              kos penyelenggaraan yang membebankan.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {start.external ? (
                <a
                  href={start.href}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-studio-ink px-6 py-2.5 text-sm font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
                >
                  Mula Percuma
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={start.href}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-studio-ink px-6 py-2.5 text-sm font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
                >
                  Mula Percuma
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              )}

              <Link
                to="/how-it-works"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-hairline-grey bg-gallery-white px-5 py-2.5 text-sm font-medium text-studio-ink transition-colors duration-150 hover:bg-mist-grey/60"
              >
                Lihat Cara Kerja
              </Link>
            </div>
          </div>

          {/* Miter-inspired right KPI + operations card */}
          <div className="lg:col-span-7">
            <div className="border border-hairline-grey bg-gallery-white p-5 sm:p-7">
              <div className="flex items-center justify-between border-b border-hairline-grey pb-4">
                <div>
                  <p className="text-xs text-soft-graphite">Ringkasan Prestasi Platform</p>
                  <p className="mt-0.5 text-sm font-semibold text-studio-ink">Infrastruktur GOSME Studio</p>
                </div>
                <span className="rounded-full bg-gosme-soft px-3 py-1 font-mono text-[11px] font-medium text-gosme">
                  Edge Aktif
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {platformStats.map((stat) => (
                  <div key={stat.label} className="border border-hairline-grey bg-[#FAFAF9] p-3.5">
                    <p className="text-[11px] text-soft-graphite">{stat.label}</p>
                    <p className="vw-tabular-nums mt-2 text-2xl font-semibold tracking-[-0.03em] text-studio-ink">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-[11px] text-gosme">{stat.delta}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 border border-hairline-grey p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-studio-ink">Kadar Terbitan &amp; Uptime Laman</p>
                  <p className="font-mono text-[11px] text-soft-graphite">6 bulan terakhir</p>
                </div>

                <div className="mt-5 grid h-36 grid-cols-6 items-end gap-3 pt-4">
                  {chartBars.map((bar, idx) => (
                    <div key={bar.month} className="flex h-full flex-col items-center justify-end gap-2">
                      <div className="flex w-full flex-1 items-end">
                        <div
                          className={`w-full transition-all duration-200 ${
                            idx === chartBars.length - 1 ? "bg-studio-ink" : "bg-mist-grey"
                          }`}
                          style={{ height: `${bar.value}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-soft-graphite">{bar.month}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
