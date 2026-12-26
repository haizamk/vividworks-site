// pragma: allowlist secret
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export type EmptyStateProps = {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-400/25 bg-[#101B2E]/70 px-6 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-2xl border border-slate-400/20 bg-slate-800/60 text-slate-300" aria-hidden="true">
        {icon ?? <Inbox size={22} />}
      </span>
      {title ? (
        <h3 className="mt-4 text-sm font-semibold text-slate-100">{title}</h3>
      ) : null}
      {description ? (
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
          {description}
        </p>
      ) : null}
      {children ? (
        <div className={`${title || description ? "mt-2" : "mt-3"} text-sm text-slate-300`}>
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
