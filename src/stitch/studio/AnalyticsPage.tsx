import { useState } from "react";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { cx } from "../../lib/cx.ts";
import { StudioShell } from "./Shell.tsx";

const ranges = {
  "7 hari": [12, 18, 9, 22, 15, 28, 19],
  "30 hari": [40, 36, 52, 48, 61, 44, 70],
  "Bulan ini": [20, 24, 18, 30, 28, 33, 26],
} as const;

export function AnalyticsPage() {
  const [range, setRange] = useState<keyof typeof ranges>("7 hari");
  const bars = ranges[range];
  const max = Math.max(...bars);

  return (
    <StudioShell title="Analitik & Saluran">
      {/* Combined Analytics + WhatsApp channel header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAE8] pb-4">
        <div className="inline-flex rounded-full border border-[#E8EAE8] bg-white p-1" role="tablist" aria-label="Tempoh analitik">
          {(Object.keys(ranges) as (keyof typeof ranges)[]).map((item) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={range === item}
              onClick={() => setRange(item)}
              className={cx(
                "cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-150",
                range === item ? "bg-[#051303] text-white" : "text-[#52525B] hover:text-[#051303]",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        <Link
          to="/studio/whatsapp"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E8EAE8] bg-white px-4 py-1.5 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303]"
        >
          <MessageCircle size={14} className="text-[#0F6B54]" aria-hidden="true" />
          Tetapan Widget WhatsApp
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="border border-[#E8EAE8] bg-white p-6 lg:col-span-8">
          <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">RINGKASAN PELAWAT</p>
          <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-[#051303]">Pelawat contoh ({range})</h2>
          <p className="mt-1 text-xs text-[#52525B]">
            Paparan rujukan antara muka sebelum penjejakan analitik langsung diaktifkan pada domain anda.
          </p>

          <div className="mt-6 flex h-52 items-end gap-2.5 border-t border-[#E8EAE8] pt-6">
            {bars.map((value, index) => (
              <div key={`${range}-${index}`} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={cx(
                      "w-full transition-all duration-200",
                      index === bars.length - 1 ? "bg-[#051303]" : "bg-[#0F6B54]/80",
                    )}
                    style={{ height: `${Math.round((value / max) * 100)}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-[#52525B]">{value}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-4 lg:col-span-4">
          {[
            ["Sesi contoh", range === "7 hari" ? "123" : "640", "Kunjungan unik ke laman"],
            ["Halaman / sesi", "1.4", "Purata halaman dibuka"],
            ["Saluran utama", "WhatsApp & Terus", "Pautan bio dan carian"],
          ].map(([label, value, note]) => (
            <article key={label} className="border border-[#E8EAE8] bg-white p-5">
              <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">{label}</p>
              <p className="vw-tabular-nums mt-2 text-2xl font-semibold tracking-tight text-[#051303]">{value}</p>
              <p className="mt-1 text-xs text-[#52525B]">{note}</p>
            </article>
          ))}
        </div>
      </div>
    </StudioShell>
  );
}
