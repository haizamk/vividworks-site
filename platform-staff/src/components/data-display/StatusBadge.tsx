// pragma: allowlist secret
import { statusBadgeClass } from "@/lib/format";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-current/15 px-2.5 py-0.5 text-xs font-semibold capitalize ${statusBadgeClass(status)}`}
    >
      <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </span>
  );
}
