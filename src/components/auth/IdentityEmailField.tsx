import { useState } from "react";
import type { InputHTMLAttributes } from "react";
import { IDENTITY_EMAIL_LOWERCASE_NOTE, normalizeIdentityEmailInput } from "../../lib/identityEmailInput.ts";
import { TextField } from "../ui/Fields.tsx";

type IdentityEmailFieldProps = {
  id: string;
  label?: string;
  error?: string;
  value: string;
  onValueChange: (value: string) => void;
  onChange?: InputHTMLAttributes<HTMLInputElement>["onChange"];
  onPaste?: InputHTMLAttributes<HTMLInputElement>["onPaste"];
  onBlur?: InputHTMLAttributes<HTMLInputElement>["onBlur"];
} & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "onPaste" | "onBlur" | "type"
>;

export function IdentityEmailField({
  id,
  label = "E-mel",
  error,
  value,
  onValueChange,
  onChange,
  onPaste,
  onBlur,
  ...props
}: IdentityEmailFieldProps) {
  const [showUppercaseNote, setShowUppercaseNote] = useState(false);

  function applyNormalized(raw: string) {
    if (/[A-Z]/.test(raw)) {
      setShowUppercaseNote(true);
    }
    onValueChange(normalizeIdentityEmailInput(raw));
  }

  return (
    <div>
      <TextField
        id={id}
        name="email"
        label={label}
        type="email"
        autoComplete="email"
        value={value}
        error={error}
        onChange={(event) => {
          applyNormalized(event.target.value);
          onChange?.(event);
        }}
        onPaste={(event) => {
          onPaste?.(event);
          if (!event.defaultPrevented) {
            const pasted = event.clipboardData.getData("text");
            const target = event.currentTarget;
            const start = target.selectionStart ?? value.length;
            const end = target.selectionEnd ?? value.length;
            const merged = value.slice(0, start) + pasted + value.slice(end);
            applyNormalized(merged);
            event.preventDefault();
          }
        }}
        onBlur={(event) => {
          applyNormalized(event.target.value);
          onBlur?.(event);
        }}
        {...props}
      />
      {showUppercaseNote ? (
        <p className="mt-1.5 text-xs leading-relaxed text-[#92400E]" role="status">
          {IDENTITY_EMAIL_LOWERCASE_NOTE}
        </p>
      ) : null}
    </div>
  );
}
