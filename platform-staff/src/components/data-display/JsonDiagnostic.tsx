// pragma: allowlist secret
import { useState } from "react";

export function JsonDiagnostic({ label, value }: { label: string; value: unknown }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="mt-2 rounded border border-slate-200 bg-slate-50 text-xs">
      <summary
        className="cursor-pointer px-3 py-2 font-medium text-slate-700"
        onClick={() => setOpen((v) => !v)}
      >
        {label} {open ? "" : "(expand)"}
      </summary>
      <pre className="max-h-64 overflow-auto border-t border-slate-200 p-3 text-[11px]">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}