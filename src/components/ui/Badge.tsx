import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../lib/cx.ts";

export type BadgeTone = "neutral" | "vivid" | "gosme" | "accent" | "success" | "warning" | "danger" | "info";
export type BadgeSize = "sm" | "md";

export type BadgeProps = {
  tone?: BadgeTone;
  size?: BadgeSize;
  dot?: boolean;
  children: ReactNode;
} & HTMLAttributes<HTMLSpanElement>;

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-line bg-surface text-ink",
  vivid: "border-vivid-blue/20 bg-vivid-blue-soft text-vivid-blue-dark",
  gosme: "border-gosme/20 bg-gosme-soft text-gosme-dark",
  accent: "border-gosme-accent/25 bg-gosme-accent-soft text-gosme-accent",
  success: "border-success-border bg-success-soft text-success",
  warning: "border-warning-border bg-warning-soft text-warning",
  danger: "border-danger-border bg-danger-soft text-danger",
  info: "border-info-border bg-info-soft text-info",
};

const dotTones: Record<BadgeTone, string> = {
  neutral: "bg-muted",
  vivid: "bg-vivid-blue",
  gosme: "bg-gosme",
  accent: "bg-gosme-accent",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

const badgeSizes: Record<BadgeSize, string> = {
  sm: "px-2.5 py-0.5 text-[11px] leading-4",
  md: "px-3 py-1 text-xs leading-4",
};

export function Badge({ tone = "neutral", size = "md", dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-[0.01em] whitespace-nowrap",
        badgeTones[tone],
        badgeSizes[size],
        className,
      )}
      {...props}
    >
      {dot ? <span className={cx("size-1.5 shrink-0 rounded-full", dotTones[tone])} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
