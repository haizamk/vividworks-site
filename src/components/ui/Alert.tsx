import type { ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import { cx } from "../../lib/cx.ts";

export type AlertTone = "info" | "success" | "warning" | "danger" | "gosme";

export type AlertProps = {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

const alertStyles: Record<AlertTone, { container: string; icon: string; Icon: typeof Info }> = {
  info: {
    container: "border-info-border bg-info-soft text-ink",
    icon: "text-info",
    Icon: Info,
  },
  success: {
    container: "border-success-border bg-success-soft text-ink",
    icon: "text-success",
    Icon: CheckCircle2,
  },
  warning: {
    container: "border-warning-border bg-warning-soft text-ink",
    icon: "text-warning",
    Icon: AlertTriangle,
  },
  danger: {
    container: "border-danger-border bg-danger-soft text-ink",
    icon: "text-danger",
    Icon: AlertCircle,
  },
  gosme: {
    container: "border-gosme/25 bg-gosme-soft text-ink",
    icon: "text-gosme",
    Icon: Sparkles,
  },
};

export function Alert({ tone = "info", title, children, action, className }: AlertProps) {
  const { container, icon, Icon } = alertStyles[tone];
  const role = tone === "danger" || tone === "warning" ? "alert" : "status";

  return (
    <div
      role={role}
      className={cx("flex items-start gap-3 rounded-2xl border px-4 py-3.5 text-sm leading-6", container, className)}
    >
      <Icon size={18} className={cx("mt-0.5 shrink-0", icon)} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold text-vivid-navy">{title}</p> : null}
        <div className={cx(title && "mt-0.5 text-ink/90")}>{children}</div>
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}
