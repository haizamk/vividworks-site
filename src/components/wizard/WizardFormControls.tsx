import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cx } from "../../lib/cx.ts";

export function WizardCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "rounded-2xl border border-[#DDD9D0] bg-white p-5 shadow-[0_1px_3px_rgba(24,24,27,0.04)] sm:p-6",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function WizardSectionHeader({
  stepNumber,
  title,
  subtitle,
  badge,
}: {
  stepNumber?: number;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE6] pb-4">
      <div className="flex items-start gap-3">
        {typeof stepNumber === "number" ? (
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#0B7A5C] text-xs font-bold text-white">
            {stepNumber}
          </span>
        ) : null}
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#18181B]">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-sm text-[#52525B]">{subtitle}</p> : null}
        </div>
      </div>
      {badge ? <div>{badge}</div> : null}
    </div>
  );
}

export function WizardField({
  id,
  label,
  required,
  hint,
  error,
  rightMeta,
  children,
}: {
  id?: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  rightMeta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-semibold text-[#18181B]">
          {label}
          {required ? <span className="ml-1 text-[#DC2626]">*</span> : null}
        </label>
        {rightMeta ? <span className="text-xs font-medium text-[#52525B]">{rightMeta}</span> : null}
      </div>
      {hint ? <p className="mt-1 text-xs text-[#52525B]">{hint}</p> : null}
      <div className="mt-2">{children}</div>
      {error ? <p className="mt-1.5 text-xs font-semibold text-[#DC2626]">{error}</p> : null}
    </div>
  );
}

const inputBaseClass =
  "w-full rounded-xl border border-[#DDD9D0] bg-white px-3.5 py-2.5 text-sm font-medium text-[#18181B] placeholder:text-[#71717A] shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-colors focus:border-[#0B7A5C] focus:ring-3 focus:ring-[#0B7A5C]/15 focus:outline-none";

export function WizardInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx("min-h-11", inputBaseClass, className)} {...props} />;
}

export function WizardSelect({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx("min-h-11", inputBaseClass, className)} {...props}>
      {children}
    </select>
  );
}

export function WizardTextarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(inputBaseClass, "leading-relaxed", className)} {...props} />;
}

export function WizardToggle({
  checked,
  onChange,
  label,
  description,
  id,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  id?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-[#DDD9D0] bg-[#FAF9F6] px-4 py-3">
      <div>
        <label htmlFor={id} className="block cursor-pointer text-sm font-semibold text-[#18181B]">
          {label}
        </label>
        {description ? <p className="mt-0.5 text-xs text-[#52525B]">{description}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-3 focus-visible:ring-[#0B7A5C]/25",
          checked ? "bg-[#0B7A5C]" : "bg-[#D4D0C7]",
        )}
      >
        <span
          className={cx(
            "inline-block size-4.5 transform rounded-full bg-white shadow-xs transition-transform",
            checked ? "translate-x-5.5" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

export function WizardOptionCard({
  selected,
  onClick,
  children,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cx(
        "cursor-pointer rounded-xl border p-3.5 text-left transition-all",
        selected
          ? "border-[#0B7A5C] bg-[#ECFDF5]/60 ring-2 ring-[#0B7A5C]/20"
          : "border-[#DDD9D0] bg-white hover:border-[#0B7A5C]/45 hover:bg-[#FAF9F6]",
        className,
      )}
    >
      {children}
    </button>
  );
}
