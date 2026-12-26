// pragma: allowlist secret
import { hasPermission } from "./platformStaffPermissions";
import type { AuditEventItem, MeResponse } from "./platformStaffTypes";

export type AuditModuleKey =
  | "staff"
  | "customers"
  | "business_accounts"
  | "websites"
  | "promotions"
  | "billing"
  | "tickets"
  | "inquiries"
  | "security"
  | "system";

export const AUDIT_MODULES: { value: AuditModuleKey; label: string; badgeClass: string }[] = [
  { value: "customers", label: "Pelanggan", badgeClass: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300" },
  { value: "business_accounts", label: "Akaun Perniagaan", badgeClass: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300" },
  { value: "websites", label: "Laman Web", badgeClass: "border-teal-500/30 bg-teal-500/15 text-teal-300" },
  { value: "promotions", label: "Promosi", badgeClass: "border-amber-500/30 bg-amber-500/15 text-amber-300" },
  { value: "billing", label: "Bil & Pembayaran", badgeClass: "border-indigo-400/30 bg-indigo-500/15 text-indigo-300" },
  { value: "tickets", label: "Tiket Sokongan", badgeClass: "border-sky-500/30 bg-sky-500/15 text-sky-300" },
  { value: "inquiries", label: "Pertanyaan", badgeClass: "border-slate-400/30 bg-slate-500/15 text-slate-200" },
  { value: "staff", label: "Pasukan Admin", badgeClass: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200" },
  { value: "security", label: "Sekuriti & Sekatan", badgeClass: "border-rose-500/35 bg-rose-500/15 text-rose-300" },
  { value: "system", label: "Sistem", badgeClass: "border-slate-500/30 bg-slate-500/15 text-slate-300" },
];

const ACTION_LABELS: Record<string, string> = {
  "platform_staff.created": "Admin baharu ditambah",
  "platform_staff.updated": "Maklumat admin dikemas kini",
  "platform_staff.role_changed": "Peranan admin diubah",
  "platform_staff.permissions_updated": "Kebenaran individu dikemas kini",
  "platform_staff.deactivated": "Admin dinyahaktifkan",
  "platform_staff.reactivated": "Admin diaktifkan semula",
  "platform_staff.protected_super_admin_blocked": "Cubaan terhadap Super Admin terlindung disekat",
  "platform_staff.unauthorized_attempt": "Cubaan akses tanpa kebenaran disekat",
  "staff.deactivated": "Admin dinyahaktifkan",
  "customer.user.created": "Pelanggan baharu ditambah",
  "customer.user.updated": "Maklumat pelanggan dikemas kini",
  "customer.user.suspended": "Akaun pelanggan digantung",
  "customer.user.unsuspended": "Akaun pelanggan diaktifkan semula",
  "customer.user.deleted": "Akaun pelanggan dipadam",
  "support.customer.viewed": "Profil pelanggan disemak",
  "tenant.created": "Akaun Perniagaan baharu dicipta",
  "tenant.updated": "Maklumat Akaun Perniagaan dikemas kini",
  "tenant.status_changed": "Status Akaun Perniagaan diubah",
  "tenant.deleted": "Akaun Perniagaan dipadam",
  "support.tenant.viewed": "Akaun Perniagaan disemak",
  "project.created": "Laman web baharu dicipta",
  "project.updated": "Maklumat laman web dikemas kini",
  "project.published": "Laman web diterbitkan",
  "project.unpublished": "Penerbitan laman web dibatalkan",
  "project.deleted": "Laman web dipadam",
  "support.project.viewed": "Laman web disemak",
  "promotion.created": "Kod promosi baharu dicipta",
  "promotion.updated": "Kod promosi dikemas kini",
  "promotion.deleted": "Kod promosi dipadam",
  "billing.subscription_adjusted": "Langganan pelanggan dilaraskan",
  "billing.webhook_replayed": "Webhook pembayaran dihantar semula",
  "billing.sandbox_catalog_updated": "Katalog harga Sandbox dikemas kini",
  "billing.live_catalog_updated": "Katalog harga Live dikemas kini",
  "payment_transactions.refunded": "Bayaran balik transaksi direkodkan",
  "support_ticket.replied": "Tiket sokongan dibalas",
  "support_ticket.status_changed": "Status tiket sokongan diubah",
  "inquiry.viewed": "Pertanyaan pelanggan disemak",
  "inquiry.exported": "Senarai pertanyaan dieksport",
};

const METADATA_KEY_LABELS: Record<string, string> = {
  platform_role: "Peranan Admin",
  previous_role: "Peranan Sebelum",
  attempted_role: "Peranan Dicuba",
  staff_status: "Status Admin",
  previous_status: "Status Sebelum",
  new_status: "Status Baharu",
  target_status: "Status Sasaran",
  reason: "Sebab",
  operation: "Operasi Disekat",
  permission: "Kebenaran Diminta",
  method: "Kaedah",
  path: "Laluan",
  granted: "Kebenaran Diberikan",
  revoked: "Kebenaran Ditarik Balik",
  effective_count: "Jumlah Kebenaran Aktif",
  has_custom_permissions: "Kebenaran Tersuai",
  changes: "Perubahan Medan",
  code: "Kod Promosi",
  label: "Label",
  plan: "Pelan",
  bootstrap: "Bootstrap Sistem",
  row_count: "Bilangan Rekod",
  format: "Format Eksport",
  message_length: "Panjang Mesej",
};

export function inferModule(event: AuditEventItem): AuditModuleKey {
  const mod = event.module;
  if (mod && AUDIT_MODULES.some((m) => m.value === mod)) {
    return mod as AuditModuleKey;
  }
  const action = event.action || "";
  if (
    action === "platform_staff.protected_super_admin_blocked" ||
    action === "platform_staff.unauthorized_attempt"
  ) {
    return "security";
  }
  if (action.startsWith("platform_staff.") || action.startsWith("staff.")) return "staff";
  if (action.startsWith("customer.user.") || action.startsWith("support.customer.")) return "customers";
  if (action.startsWith("tenant.") || action.startsWith("support.tenant.")) return "business_accounts";
  if (action.startsWith("project.") || action.startsWith("support.project.")) return "websites";
  if (action.startsWith("promotion.")) return "promotions";
  if (action.startsWith("billing.") || action.startsWith("payment_transactions.")) return "billing";
  if (action.startsWith("support_ticket.")) return "tickets";
  if (action.startsWith("inquiry.")) return "inquiries";
  return "system";
}

export function getModuleMeta(key: string) {
  return AUDIT_MODULES.find((m) => m.value === key) ?? AUDIT_MODULES[AUDIT_MODULES.length - 1];
}

export function formatActionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];
  return action
    .replaceAll(".", " - ")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatCategoryLabel(category?: string): string {
  switch (category) {
    case "security":
      return "Sekuriti & Sekatan";
    case "view":
      return "Akses & Semakan";
    case "mutation":
      return "Tindakan Pentadbiran";
    default:
      return "Aktiviti";
  }
}

export function formatTargetTypeLabel(targetType?: string | null): string {
  switch (targetType) {
    case "user":
      return "Pelanggan";
    case "tenant":
      return "Akaun Perniagaan";
    case "project":
      return "Laman Web";
    case "platform_staff":
      return "Admin";
    case "promotion":
      return "Promosi";
    case "support_ticket":
      return "Tiket Sokongan";
    case "inquiry":
      return "Pertanyaan";
    case "inquiry_export":
      return "Eksport Pertanyaan";
    case "permission":
      return "Kebenaran Sistem";
    case "billing_catalog":
      return "Katalog Harga";
    case "billing_webhook_event":
      return "Webhook Pembayaran";
    default:
      return targetType ? targetType.replaceAll("_", " ") : "Platform";
  }
}

export function formatActorDisplay(event: AuditEventItem): { name: string; email?: string } {
  const actorName = event.actor?.name?.trim();
  const actorEmail = event.actor?.email?.trim();
  if (actorName) return { name: actorName, email: actorEmail || undefined };
  if (actorEmail) return { name: actorEmail };
  if (event.actor_user_id) return { name: `Pengguna #${event.actor_user_id.slice(0, 8)}` };
  return { name: "Sistem GOSME" };
}

export function formatTargetDisplay(event: AuditEventItem): string {
  const typeLabel = formatTargetTypeLabel(event.target_type);
  if (event.target_label?.trim()) {
    return `${typeLabel}: ${event.target_label.trim()}`;
  }
  if (event.target_id) {
    const shortId = event.target_id.length > 16 ? `${event.target_id.slice(0, 8)}...` : event.target_id;
    return `${typeLabel} (${shortId})`;
  }
  return typeLabel;
}

export function formatActivitySentence(event: AuditEventItem): string {
  const actor = formatActorDisplay(event).name;
  const actionLabel = formatActionLabel(event.action);
  const target = event.target_label?.trim() || (event.target_type ? formatTargetTypeLabel(event.target_type) : "");
  if (target) {
    return `${actor} - ${actionLabel} (${target}).`;
  }
  return `${actor} - ${actionLabel}.`;
}

export function formatHumanMetadata(
  metadata?: Record<string, unknown>,
): { label: string; value: string }[] {
  if (!metadata || typeof metadata !== "object") return [];
  const entries: { label: string; value: string }[] = [];

  for (const [key, rawValue] of Object.entries(metadata)) {
    if (rawValue === null || rawValue === undefined || rawValue === "") continue;
    const label = METADATA_KEY_LABELS[key] ?? key.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

    if (typeof rawValue === "boolean") {
      entries.push({ label, value: rawValue ? "Ya" : "Tidak" });
    } else if (Array.isArray(rawValue)) {
      if (rawValue.length === 0) continue;
      entries.push({
        label,
        value: rawValue.map((v) => (typeof v === "object" ? JSON.stringify(v) : String(v))).join(", "),
      });
    } else if (typeof rawValue === "object") {
      const pairs = Object.entries(rawValue as Record<string, unknown>).map(([k, v]) => {
        if (v && typeof v === "object" && "from" in v && "to" in v) {
          const diff = v as { from?: unknown; to?: unknown };
          return `${k}: "${String(diff.from ?? "-")}" -> "${String(diff.to ?? "-")}"`;
        }
        return `${k}: ${String(v ?? "-")}`;
      });
      if (pairs.length > 0) {
        entries.push({ label, value: pairs.join(" | ") });
      }
    } else {
      entries.push({ label, value: String(rawValue) });
    }
  }

  return entries;
}

export function resolveTargetLink(
  event: AuditEventItem,
  me: MeResponse | null,
): { to: string; label: string } | null {
  const id = event.target_id;
  switch (event.target_type) {
    case "user":
      if (id && hasPermission(me, "users.view")) return { to: `/users/${id}`, label: "Lihat Pelanggan" };
      break;
    case "tenant":
      if (id && hasPermission(me, "tenants.view")) return { to: `/tenants/${id}`, label: "Lihat Akaun Perniagaan" };
      break;
    case "project":
      if (id && hasPermission(me, "projects.view")) return { to: `/projects/${id}`, label: "Lihat Laman Web" };
      break;
    case "support_ticket":
      if (id && hasPermission(me, "tickets.view")) return { to: `/tickets/${id}`, label: "Buka Tiket" };
      break;
    case "inquiry":
      if (id && hasPermission(me, "inquiries.view")) return { to: `/inquiries/${id}`, label: "Lihat Pertanyaan" };
      break;
    case "platform_staff":
      if (hasPermission(me, "staff.view")) return { to: "/staff", label: "Buka Pasukan Admin" };
      break;
    case "promotion":
      if (hasPermission(me, "promotions.view")) return { to: "/promotions", label: "Lihat Promosi" };
      break;
    case "billing_catalog":
      if (hasPermission(me, "subscriptions.view")) return { to: "/billing", label: "Lihat Harga Pelan" };
      break;
    case "billing_webhook_event":
      if (hasPermission(me, "payment_transactions.view")) return { to: "/payments", label: "Lihat Pembayaran" };
      break;
    default:
      break;
  }
  return null;
}

export function isBlockedOutcome(event: AuditEventItem): boolean {
  return (
    event.outcome === "blocked" ||
    event.action === "platform_staff.protected_super_admin_blocked" ||
    event.action === "platform_staff.unauthorized_attempt"
  );
}
