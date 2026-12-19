import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { AlertCircle } from "lucide-react";
import { cx } from "../../lib/cx.ts";

export type FieldTone = "vivid" | "gosme";

const baseControlClass =
  "mt-2 min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-base text-ink shadow-xs transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted sm:text-sm";

function stateBorderClass(error: string | undefined, tone: FieldTone): string {
  if (error) {
    return "border-danger bg-danger-soft/35 focus-visible:outline-none focus-visible:border-danger focus-visible:ring-3 focus-visible:ring-danger/20";
  }
  if (tone === "gosme") {
    return "border-border-strong/75 hover:border-border-strong focus-visible:outline-none focus-visible:border-gosme focus-visible:ring-3 focus-visible:ring-gosme/20";
  }
  return "border-border-strong/75 hover:border-border-strong focus-visible:outline-none focus-visible:border-vivid-blue focus-visible:ring-3 focus-visible:ring-vivid-blue/20";
}

function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  const errorId = `${id}-ralat`;
  const hintId = `${id}-petunjuk`;
  return (
    <div>
      <label htmlFor={id} className="inline-flex items-center gap-1 text-sm font-semibold text-vivid-navy">
        <span>{label}</span>
        {required ? (
          <span className="text-danger" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {hint && !error ? (
        <p id={hintId} className="mt-1.5 text-xs leading-5 text-muted sm:text-sm">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger">
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, hint: string | undefined, error: string | undefined): string | undefined {
  if (error) return `${id}-ralat`;
  if (hint) return `${id}-petunjuk`;
  return undefined;
}

export type TextFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
} & InputHTMLAttributes<HTMLInputElement>;

export function TextField({ id, label, hint, error, tone = "vivid", required, className, ...props }: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <input
        id={id}
        required={required}
        className={cx(baseControlClass, stateBorderClass(error, tone), className)}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
    </FieldShell>
  );
}

export type AreaFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function AreaField({ id, label, hint, error, tone = "vivid", required, className, ...props }: AreaFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <textarea
        id={id}
        required={required}
        className={cx(baseControlClass, "min-h-32 resize-y py-3", stateBorderClass(error, tone), className)}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
    </FieldShell>
  );
}

export type SelectFieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  tone?: FieldTone;
} & SelectHTMLAttributes<HTMLSelectElement>;

export function SelectField({
  id,
  label,
  hint,
  error,
  tone = "vivid",
  required,
  className,
  children,
  ...props
}: SelectFieldProps) {
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <select
        id={id}
        required={required}
        className={cx(baseControlClass, "pr-9", stateBorderClass(error, tone), className)}
        {...props}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      >
        {children}
      </select>
    </FieldShell>
  );
}
