import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { StudioShell } from "./Shell.tsx";

export function AnalyticsPage() {
  return (
    <StudioShell title="Analitik & Saluran">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAE8] pb-4">
        <p className="font-mono text-[11px] tracking-[0.08em] text-[#52525B] uppercase">
          Statistik Pelawat &amp; Penukaran
        </p>

        <Link
          to="/studio/whatsapp"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#E8EAE8] bg-white px-4 py-1.5 text-xs font-medium text-[#051303] transition-colors hover:border-[#051303]"
        >
          <MessageCircle size={14} className="text-[#0F6B54]" aria-hidden="true" />
          Tetapan Widget WhatsApp
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>

      <section className="border border-[#E8EAE8] bg-white px-6 py-20 text-center">
        <p className="font-mono text-[10px] tracking-[0.08em] text-[#52525B] uppercase">Analitik Laman</p>
        <h2 className="mt-2 text-lg font-semibold tracking-tight text-[#051303]">Data tidak dijumpai</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-[#52525B]">
          Belum ada data pelawat atau klik WhatsApp direkodkan untuk akaun anda. Terbitkan laman web anda untuk mula mengumpul statistik.
        </p>
      </section>
    </StudioShell>
  );
}
