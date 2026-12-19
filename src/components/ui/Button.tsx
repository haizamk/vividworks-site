import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { cx } from "../../lib/cx.ts";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "light"
  | "outlineLight"
  | "gosme"
  | "gosmeSecondary"
  | "gosmeGhost"
  | "onGosme"
  | "danger"
  | "dangerGhost"
  /* Legacy aliases mapped onto GOSME tokens for F2–F4 compatibility */
  | "indigo"
  | "indigoSecondary"
  | "indigoGhost"
  | "onIndigo";

export type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = {
  children: ReactNode;
  href?: string;
  external?: boolean;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: "xl" | "full";
  fullWidth?: boolean;
  loading?: boolean;
  className?: string;
  type?: "button" | "submit" | "reset";
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  ariaControls?: string;
};

const gosmePrimary =
  "bg-gosme text-white shadow-xs hover:bg-gosme-dark focus-visible:outline-gosme";
const gosmeSecondary =
  "border border-line bg-white text-ink shadow-xs hover:border-gosme/40 hover:bg-gosme-soft focus-visible:outline-gosme";
const gosmeGhost =
  "bg-transparent text-ink hover:bg-gosme-soft focus-visible:outline-gosme";
const onGosme =
  "bg-white text-gosme-dark shadow-xs hover:bg-gosme-soft focus-visible:outline-white";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-vivid-blue text-white shadow-xs hover:bg-vivid-blue-dark focus-visible:outline-vivid-blue",
  secondary:
    "border border-line bg-white text-vivid-navy shadow-xs hover:border-border-strong/60 hover:bg-surface focus-visible:outline-vivid-blue",
  ghost:
    "bg-transparent text-vivid-navy hover:bg-surface focus-visible:outline-vivid-blue",
  light:
    "bg-white text-vivid-blue-dark shadow-xs hover:bg-vivid-blue-soft focus-visible:outline-white",
  outlineLight:
    "border border-white/50 bg-transparent text-white hover:bg-white/12 focus-visible:outline-white",
  gosme: gosmePrimary,
  gosmeSecondary,
  gosmeGhost,
  onGosme,
  danger:
    "bg-danger text-white shadow-xs hover:bg-danger/90 focus-visible:outline-danger",
  dangerGhost:
    "bg-transparent text-danger hover:bg-danger-soft focus-visible:outline-danger",
  /* Legacy frontpage/studio variants now inherit GOSME jade tokens */
  indigo: gosmePrimary,
  indigoSecondary: gosmeSecondary,
  indigoGhost: gosmeGhost,
  onIndigo: onGosme,
};

const sizes: Record<ButtonSize, string> = {
  sm: "min-h-10 px-3.5 py-2 text-sm",
  md: "min-h-11 px-4 py-2.5 text-sm",
  lg: "min-h-12 px-5 py-3 text-[15px]",
};

export function Button({
  children,
  href,
  external = false,
  variant = "primary",
  size = "md",
  shape = "xl",
  fullWidth = false,
  loading = false,
  className,
  type = "button",
  onClick,
  disabled = false,
  ariaLabel,
  ariaExpanded,
  ariaControls,
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const classes = cx(
    "inline-flex cursor-pointer items-center justify-center gap-2 text-center font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,box-shadow,transform] duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100",
    shape === "full" ? "rounded-full" : "rounded-xl",
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );

  const content = (
    <>
      {loading ? <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" /> : null}
      {children}
    </>
  );

  if (href && !isDisabled) {
    if (external || href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:")) {
      return (
        <a href={href} className={classes} onClick={onClick} aria-label={ariaLabel}>
          {content}
          {external ? <span className="sr-only"> (pautan luaran)</span> : null}
        </a>
      );
    }
    if (href.startsWith("#")) {
      return (
        <a href={href} className={classes} onClick={onClick} aria-label={ariaLabel}>
          {content}
        </a>
      );
    }
    return (
      <Link to={href} className={classes} onClick={onClick} aria-label={ariaLabel}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
    >
      {content}
    </button>
  );
}
