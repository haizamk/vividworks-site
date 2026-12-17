// pragma: allowlist secret
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatMoney(amount: string | null | undefined, currency: string | null | undefined): string {
  if (amount == null || amount === "") return "—";
  const c = currency?.toUpperCase() ?? "";
  return c ? `${amount} ${c}` : amount;
}

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-900",
  suspended: "bg-amber-100 text-amber-900",
  closed: "bg-slate-200 text-slate-800",
  processed: "bg-emerald-100 text-emerald-900",
  pending: "bg-amber-100 text-amber-900",
  failed: "bg-red-100 text-red-900",
  completed: "bg-emerald-100 text-emerald-900",
};

export function statusBadgeClass(status: string): string {
  return STATUS_STYLES[status.toLowerCase()] ?? "bg-slate-100 text-slate-800";
}