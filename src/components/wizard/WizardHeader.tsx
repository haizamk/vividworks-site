import { LayoutDashboard, RotateCcw, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { Logo } from "../../components/brand/Logo.tsx";

export function WizardHeader({
  planLabel,
  currentStep,
  totalSteps,
  onSaveDraft,
  onReset,
}: {
  planLabel: string;
  currentStep: number;
  totalSteps: number;
  onSaveDraft: () => void;
  onReset: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#DDD9D0] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7A5C]" aria-label="gosme.my, halaman utama">
            <Logo size="sm" />
          </Link>
          <Link
            to="/studio"
            className="hidden items-center gap-1.5 rounded-full border border-[#0B7A5C]/25 bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#0B7A5C] transition-colors hover:bg-[#D1FAE5] sm:inline-flex"
          >
            <LayoutDashboard size={13} aria-hidden="true" />
            Studio
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-[#DDD9D0] bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-[#18181B]">
            <span className="sm:hidden">{planLabel.replace(" (Percuma)", "")}</span>
            <span className="hidden sm:inline">{planLabel}</span>
          </span>
          <span className="hidden text-xs font-medium whitespace-nowrap text-[#52525B] md:inline">
            Langkah {currentStep + 1} daripada {totalSteps}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onSaveDraft}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#DDD9D0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B7A5C] transition-colors hover:border-[#0B7A5C]/40 hover:bg-[#ECFDF5]/60 sm:text-sm"
          >
            <Save size={14} aria-hidden="true" />
            <span>Simpan Draf</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#52525B] transition-colors hover:bg-[#F5F4F0] hover:text-[#18181B] sm:text-sm"
            title="Bermula semula"
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Bermula Semula</span>
          </button>
        </div>
      </div>
    </header>
  );
}
