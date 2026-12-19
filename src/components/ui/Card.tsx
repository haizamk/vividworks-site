import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../../lib/cx.ts";

export type CardVariant = "default" | "elevated" | "surface" | "outlined" | "interactive" | "vivid" | "gosme";
export type CardPadding = "none" | "sm" | "md" | "lg";

export type CardProps = {
  as?: "div" | "section" | "article" | "aside";
  variant?: CardVariant;
  padding?: CardPadding;
  children: ReactNode;
} & HTMLAttributes<HTMLElement>;

const cardVariants: Record<CardVariant, string> = {
  default: "border border-line bg-white shadow-card",
  elevated: "border border-line/80 bg-white shadow-elevated",
  surface: "border border-line bg-surface",
  outlined: "border border-line bg-transparent",
  interactive:
    "border border-line bg-white shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:border-gosme/45 hover:shadow-elevated",
  vivid: "border border-vivid-blue/25 bg-vivid-blue-soft/60",
  gosme: "border border-gosme/25 bg-gosme-soft/75",
};

const cardPaddings: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export function Card({
  as: Component = "div",
  variant = "default",
  padding = "md",
  className,
  children,
  ...props
}: CardProps) {
  return (
    <Component
      className={cx("rounded-2xl text-ink", cardVariants[variant], cardPaddings[padding], className)}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({
  as: Component = "h3",
  className,
  children,
  ...props
}: { as?: "h2" | "h3" | "h4" } & HTMLAttributes<HTMLHeadingElement>) {
  return (
    <Component
      className={cx("text-lg font-semibold tracking-tight text-vivid-navy", className)}
      {...props}
    >
      {children}
    </Component>
  );
}

export function CardDescription({ className, children, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cx("text-sm leading-6 text-muted", className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("mt-4", className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("mt-5 flex flex-wrap items-center gap-2.5 border-t border-line pt-4", className)} {...props}>
      {children}
    </div>
  );
}
