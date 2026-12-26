// pragma: allowlist secret
export type StatusCategory =
  | "account"
  | "website"
  | "publication"
  | "payment"
  | "ticket"
  | "generic";

export type StatusBadgeProps = {
  status: string;
  label?: string;
  category?: StatusCategory;
  size?: "sm" | "md";
};

type Tone = "emerald" | "amber" | "cyan" | "rose" | "slate";

const TONE_CLASS: Record<Tone, string> = {
  emerald: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  amber: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  cyan: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
  rose: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  slate: "border-slate-500/30 bg-slate-500/15 text-slate-300",
};

const DEFAULT_LABELS: Record<string, string> = {
  active: "Aktif",
  aktif: "Aktif",
  published: "Diterbitkan",
  diterbitkan: "Diterbitkan",
  completed: "Selesai",
  paid: "Dibayar",
  succeeded: "Berjaya",
  processed: "Diproses",
  resolved: "Selesai",
  verified: "Disahkan",
  pending: "Menunggu",
  menunggu: "Menunggu",
  suspended: "Digantung",
  generating: "Menjana",
  processing: "Diproses",
  draft: "Draf",
  draf: "Draf",
  open: "Terbuka",
  new: "Baharu",
  in_progress: "Sedang Diproses",
  failed: "Gagal",
  gagal: "Gagal",
  inactive: "Tidak Aktif",
  disabled: "Tidak Aktif",
  cancelled: "Dibatalkan",
  canceled: "Dibatalkan",
  deleted: "Dipadam",
  closed: "Ditutup",
  unpublished: "Belum Diterbitkan",
};

function resolveTone(status: string, category: StatusCategory): Tone {
  const key = status.trim().toLowerCase();

  if (
    ["active", "aktif", "published", "diterbitkan", "completed", "paid", "succeeded", "processed", "resolved", "verified"].includes(key)
  ) {
    return "emerald";
  }

  if (["pending", "menunggu", "suspended", "generating", "processing"].includes(key)) {
    return "amber";
  }

  if (["draft", "draf", "open", "new", "in_progress", "unpublished"].includes(key)) {
    return category === "publication" && key === "draft" ? "slate" : "cyan";
  }

  if (["failed", "gagal", "inactive", "disabled", "cancelled", "canceled", "deleted"].includes(key)) {
    return "rose";
  }

  return "slate";
}

export function StatusBadge({
  status,
  label,
  category = "generic",
  size = "md",
}: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase();
  const displayLabel = label ?? DEFAULT_LABELS[normalized] ?? status;
  const toneClass = TONE_CLASS[resolveTone(status, category)];
  const sizeClass =
    size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${sizeClass} ${toneClass}`}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  );
}
