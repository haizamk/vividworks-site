import { cx } from "../../lib/cx.ts";

export type LogoProps = {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  markOnly?: boolean;
  showDomain?: boolean;
  className?: string;
};

const markSizes = {
  sm: 28,
  md: 32,
  lg: 38,
} as const;

const wordSizes = {
  sm: "text-base",
  md: "text-[1.125rem]",
  lg: "text-xl",
} as const;

export function GosmeMark({
  size = 32,
  tone = "dark",
}: {
  size?: number;
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill={light ? "#FFFFFF" : "#0F6B54"}
      />
      <path
        d="M22.6 10.35A10 10 0 1 0 30 20H21.2"
        stroke={light ? "#0F6B54" : "#FFFFFF"}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M29.4 7.8L30.45 10.45L33.1 11.5L30.45 12.55L29.4 15.2L28.35 12.55L25.7 11.5L28.35 10.45L29.4 7.8Z"
        fill={light ? "#B34D24" : "#F4A261"}
      />
    </svg>
  );
}

export function Logo({
  tone = "dark",
  size = "md",
  markOnly = false,
  showDomain = true,
  className,
}: LogoProps) {
  const light = tone === "light";
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <GosmeMark size={markSizes[size]} tone={tone} />
      {!markOnly ? (
        <span
          className={cx(
            "font-extrabold tracking-[-0.03em]",
            wordSizes[size],
            light ? "text-white" : "text-vivid-navy",
          )}
        >
          gosme
          {showDomain ? (
            <span className={cx("font-bold", light ? "text-[#8CD6BE]" : "text-gosme")}>.my</span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
