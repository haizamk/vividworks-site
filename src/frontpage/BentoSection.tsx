import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Bell,
  Check,
  CreditCard,
  Globe,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
  Settings,
} from "lucide-react";
import { Link } from "react-router-dom";
import { futureTarget } from "../lib/actions.ts";
import { cx } from "../lib/cx.ts";

const studioNavItems = [
  { label: "Papan Pemuka", icon: LayoutDashboard, active: false },
  { label: "Laman Web Saya", icon: Globe, active: true, badge: "02" },
  { label: "AI Generator", icon: Sparkles, active: false },
  { label: "WhatsApp", icon: MessageSquare, active: false },
  { label: "Langganan & Bil", icon: CreditCard, active: false },
  { label: "Tetapan", icon: Settings, active: false },
] as const;

export function BentoSection() {
  const start = futureTarget("bina-website");
  const [viewMode, setViewMode] = useState<"desktop" | "mobile">("desktop");

  return (
    <section
      id="studio"
      aria-labelledby="studio-tajuk"
      className="scroll-mt-20 border-t border-hairline-grey bg-gallery-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1300px] px-4 sm:px-6 lg:px-8">
        {/* Atomize-inspired centered header + paired pill CTAs */}
        <div className="mx-auto max-w-2xl text-center">
          <h2
            id="studio-tajuk"
            className="text-[2rem] leading-[1.1] font-semibold tracking-[-0.04em] text-studio-ink sm:text-[2.75rem]"
          >
            Semua kawalan laman web dalam satu Studio
          </h2>
          <p className="mt-4 text-[15px] leading-[1.55] text-soft-graphite sm:text-base">
            Urus janaan AI, sunting kandungan, pantau pelawat dan terbitkan ke domain anda daripada satu ruang kerja
            kemas.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/templates"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-hairline-grey bg-gallery-white px-5 py-2 text-sm font-medium text-studio-ink transition-colors duration-150 hover:bg-mist-grey/60"
            >
              Pratonton Templat
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>

            {start.external ? (
              <a
                href={start.href}
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-studio-ink px-5 py-2 text-sm font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
              >
                Cuba GOSME Sekarang
              </a>
            ) : (
              <Link
                to={start.href}
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-studio-ink px-5 py-2 text-sm font-medium text-gallery-white transition-opacity duration-150 hover:opacity-90"
              >
                Cuba GOSME Sekarang
              </Link>
            )}
          </div>
        </div>

        {/* Atomize-inspired dark Studio Ink bento showcase */}
        <div className="mt-12 rounded-[24px] bg-studio-ink p-4 text-gallery-white sm:p-6 lg:p-8">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-12">
            {/* Column 1: Live notification + Traffic chart */}
            <div className="flex flex-col gap-4 lg:col-span-4">
              <div className="rounded-2xl border border-white/10 bg-[#0E1B0C] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gosme/25 text-[#8CD6BE]">
                      <Bell size={15} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gallery-white">Laman diterbitkan</p>
                      <p className="mt-0.5 text-xs text-white/65">
                        dapursuria.gosme.my aktif di Edge Cloudflare.
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-gosme/25 px-2 py-0.5 font-mono text-[10px] text-[#8CD6BE]">
                    LIVE
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-white/10 bg-[#0E1B0C] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-white/60">Pelawat bulanan</p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="vw-tabular-nums text-2xl font-semibold tracking-tight text-gallery-white">
                        1,428
                      </span>
                      <span className="text-xs font-medium text-[#8CD6BE]">+24%</span>
                    </div>
                  </div>
                  <Activity size={16} className="text-white/50" aria-hidden="true" />
                </div>

                <svg
                  viewBox="0 0 280 96"
                  className="mt-5 h-24 w-full"
                  role="img"
                  aria-label="Graf peningkatan pelawat bulanan laman web"
                >
                  <path
                    d="M6 82 L46 66 L86 72 L126 42 L166 52 L206 28 L244 16 L274 24"
                    fill="none"
                    stroke="#00ADEF"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="244" cy="16" r="4" fill="#FFFFFF" />
                </svg>

                <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-white/50">
                  <span>1H</span>
                  <span>1M</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">30H</span>
                  <span>3B</span>
                  <span>1T</span>
                </div>
              </div>
            </div>

            {/* Column 2: Tenant header + View switcher + Live template preview + Subdomain bar */}
            <div className="flex flex-col gap-4 lg:col-span-4">
              <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0E1B0C] px-4 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-gosme text-xs font-bold text-gallery-white">
                    DS
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gallery-white">Dapur Suria</p>
                    <p className="font-mono text-[11px] text-white/55">Pelan Grow · Aktif</p>
                  </div>
                </div>
                <span className="rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] text-[#8CD6BE]">
                  SSL OK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-full border border-white/10 bg-[#0E1B0C] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("desktop")}
                  className={cx(
                    "rounded-full py-1.5 text-xs font-medium transition-colors duration-150",
                    viewMode === "desktop" ? "bg-white/15 text-gallery-white" : "text-white/60 hover:text-white",
                  )}
                >
                  Paparan Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("mobile")}
                  className={cx(
                    "rounded-full py-1.5 text-xs font-medium transition-colors duration-150",
                    viewMode === "mobile" ? "bg-white/15 text-gallery-white" : "text-white/60 hover:text-white",
                  )}
                >
                  Paparan Telefon
                </button>
              </div>

              <div className="overflow-hidden border border-white/15 bg-[#122010]">
                <img
                  src={
                    viewMode === "desktop"
                      ? "/templates/food-restaurant-desktop.svg"
                      : "/templates/food-restaurant-mobile.svg"
                  }
                  alt="Pratonton langsung editor GOSME Studio"
                  className="h-36 w-full object-cover object-top"
                />
              </div>

              <div className="flex items-center justify-between gap-2 rounded-full border border-white/15 bg-[#0E1B0C] px-4 py-2">
                <span className="truncate font-mono text-xs text-white/80">kedaimaju.gosme.my</span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gosme px-3 py-1 text-[11px] font-medium text-gallery-white">
                  <Check size={12} aria-hidden="true" />
                  Tersedia
                </span>
              </div>
            </div>

            {/* Column 3: Typography tile + Studio sidebar + Publish summary */}
            <div className="flex flex-col gap-4 md:col-span-2 lg:col-span-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0E1B0C] p-4 text-center">
                  <p className="text-[11px] text-white/55">Tipografi</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-[#8CD6BE]">Aa</p>
                  <p className="mt-1 font-mono text-[10px] text-white/55">Jakarta · 600</p>
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0E1B0C] p-4">
                  <p className="text-[11px] text-white/55">Kuota AI Bulan Ini</p>
                  <p className="vw-tabular-nums mt-2 text-2xl font-semibold text-gallery-white">
                    4 <span className="text-sm font-normal text-white/50">/ 5</span>
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-white/10">
                    <div className="h-full w-4/5 rounded-full bg-[#00ADEF]" />
                  </div>
                </div>
              </div>

              <div className="flex-1 rounded-2xl border border-white/10 bg-[#0E1B0C] p-3">
                <ul className="space-y-1">
                  {studioNavItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li
                        key={item.label}
                        className={cx(
                          "flex items-center justify-between rounded-xl px-3 py-2 text-xs",
                          item.active ? "bg-white/10 font-semibold text-gallery-white" : "text-white/65",
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon size={14} aria-hidden="true" />
                          {item.label}
                        </span>
                        {"badge" in item && item.badge ? (
                          <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] text-white">
                            {item.badge}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
