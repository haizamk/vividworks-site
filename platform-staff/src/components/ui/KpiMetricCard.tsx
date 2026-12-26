// pragma: allowlist secret
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type KpiTone = "emerald" | "cyan" | "amber" | "rose" | "slate";

export type KpiDelta = {
  label: string;
  tone?: "positive" | "negative" | "neutral";
};

export type KpiMetricCardProps = {
  title: string;
  value: string | number;
  description?: string;
  delta?: KpiDelta;
  icon?: ReactNode;
  tone?: KpiTone;
  to?: string;
  linkLabel?: string;
};

const TONE_STYLES: Record<KpiTone, { card: string; icon: string }> = {
  emerald: {
    card: "border-emerald-500/25 from-emerald-500/[0.12] via-[#101B2E] to-[#101B2E]",
    icon: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25",
  },
  cyan: {
    card: "border-cyan-500/25 from-cyan-500/[0.12] via-[#101B2E] to-[#101B2E]",
    icon: "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/25",
  },
  amber: {
    card: "border-amber-500/25 from-amber-500/[0.12] via-[#101B2E] to-[#101B2E]",
    icon: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/25",
  },
  rose: {
    card: "border-rose-500/25 from-rose-500/[0.12] via-[#101B2E] to-[#101B2E]",
    icon: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/25",
  },
  slate: {
    card: "border-slate-500/25 from-slate-500/[0.08] via-[#101B2E] to-[#101B2E]",
    icon: "bg-slate-500/15 text-slate-300 ring-1 ring-slate-500/25",
  },
};

const DELTA_STYLES: Record<NonNullable<KpiDelta["tone"]>, string> = {
  positive: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  negative: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  neutral: "border-slate-500/30 bg-slate-500/15 text-slate-300",
};

export function KpiMetricCard({
  title,
  value,
  description,
  delta,
  icon,
  tone = "emerald",
  to,
  linkLabel = "Lihat butiran",
}: KpiMetricCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <article
      className={`flex flex-col justify-between rounded-2xl border bg-gradient-to-br p-5 shadow-[0_12px_28px_-18px_rgba(2,6,23,0.75)] ${styles.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium tracking-wide text-slate-300">{title}</p>
          <p className="vw-tabular-nums mt-2 text-3xl font-bold tracking-tight text-slate-50">
            {value}
          </p>
        </div>
        {icon ? (
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${styles.icon}`} aria-hidden="true">
            {icon}
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {delta ? (
            <span
              className={`vw-tabular-nums inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${DELTA_STYLES[delta.tone ?? "neutral"]}`}
            >
              {delta.label}
            </span>
          ) : null}
          {description ? (
            <p className="text-xs text-slate-400">{description}</p>
          ) : null}
        </div>
        {to ? (
          <Link
            to={to}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 transition-colors hover:text-emerald-200"
          >
            <span>{linkLabel}</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
    </article>
  );
}
