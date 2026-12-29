// pragma: allowlist secret
import type { MeResponse, PlatformRole } from "./platformStaffTypes";

export const NAV_GROUPS = [
  "UTAMA",
  "PENGURUSAN",
  "KOMERSIAL",
  "SOKONGAN",
  "PENTADBIRAN",
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];

export type NavItem = {
  to: string;
  label: string;
  /** Any listed permission grants visibility (empty = all authenticated staff). */
  anyOf: string[];
  superAdminOnly?: boolean;
  group?: NavGroup;
  hiddenInSidebar?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Ringkasan Admin", anyOf: [], group: "UTAMA" },
  { to: "/users", label: "Pelanggan", anyOf: ["users.view"], group: "PENGURUSAN" },
  {
    to: "/tenants",
    label: "Akaun Perniagaan",
    anyOf: ["tenants.view"],
    group: "PENGURUSAN",
    hiddenInSidebar: true,
  },
  { to: "/projects", label: "Laman Web", anyOf: ["projects.view"], group: "PENGURUSAN" },
  {
    to: "/promotions",
    label: "Promosi",
    anyOf: ["promotions.view", "promotions.manage"],
    group: "KOMERSIAL",
  },
  {
    to: "/billing",
    label: "Harga Pelan",
    anyOf: ["subscriptions.view", "payment_transactions.view", "billing.webhooks.view"],
    group: "KOMERSIAL",
  },
  {
    to: "/payments",
    label: "Pembayaran",
    anyOf: ["payment_transactions.view"],
    group: "KOMERSIAL",
  },
  {
    to: "/accounting",
    label: "Akaunting",
    anyOf: ["accounting.view"],
    group: "KOMERSIAL",
  },
  {
    to: "/tickets",
    label: "Tiket Sokongan",
    anyOf: ["tickets.view", "tickets.manage"],
    group: "SOKONGAN",
  },
  {
    to: "/inquiries",
    label: "Pertanyaan",
    anyOf: ["inquiries.view"],
    group: "SOKONGAN",
  },
  {
    to: "/staff",
    label: "Pasukan Admin",
    anyOf: ["staff.view", "staff.manage"],
    group: "PENTADBIRAN",
  },
  {
    to: "/audit",
    label: "Rekod Audit",
    anyOf: ["audit.full", "audit.support_filtered"],
    group: "PENTADBIRAN",
  },
  {
    to: "/activity",
    label: "Rekod Aktiviti",
    anyOf: ["audit.full", "audit.support_filtered"],
    group: "PENTADBIRAN",
  },
  {
    to: "/ai-routing",
    label: "AI Routing & Pelan",
    anyOf: [],
    superAdminOnly: true,
    group: "PENTADBIRAN",
  },
  {
    to: "/databases",
    label: "Database Hosting",
    anyOf: [],
    superAdminOnly: true,
    group: "PENTADBIRAN",
  },
];

export function isSuperAdmin(me: MeResponse | null): boolean {
  return me?.staff?.platform_role === "SUPER_ADMIN" && me?.staff?.status === "active";
}

export function hasPermission(me: MeResponse | null, permission: string): boolean {
  if (!me) return false;
  return me.permissions.includes(permission);
}

export function canSeeNavItem(me: MeResponse | null, item: NavItem): boolean {
  if (!me) return false;
  if (item.superAdminOnly) return isSuperAdmin(me);
  if (item.anyOf.length === 0) return true;
  return item.anyOf.some((p) => me.permissions.includes(p));
}

export function visibleNav(me: MeResponse | null): NavItem[] {
  return NAV_ITEMS.filter((item) => canSeeNavItem(me, item));
}

export function visibleSidebarNav(me: MeResponse | null): NavItem[] {
  return NAV_ITEMS.filter((item) => !item.hiddenInSidebar && canSeeNavItem(me, item));
}

export function auditEndpoint(me: MeResponse | null): "/audit-events" | "/audit-events/support" | null {
  if (hasPermission(me, "audit.full")) return "/audit-events";
  if (hasPermission(me, "audit.support_filtered")) return "/audit-events/support";
  return null;
}

export function formatRoleLabel(role: PlatformRole | string | undefined | null): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Super Admin";
    case "ADMIN":
      return "Admin";
    case "BILLING_ADMIN":
      return "Admin Bil";
    case "SUPPORT":
      return "Sokongan";
    default:
      return role ? String(role) : "Admin";
  }
}

export function roleAccessSummary(role: PlatformRole | string | undefined | null): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Akses: Super Admin — Semua fungsi";
    case "ADMIN":
      return "Akses: Pengurusan & operasi penuh";
    case "BILLING_ADMIN":
      return "Akses: Komersial, pelan & bil";
    case "SUPPORT":
      return "Akses: Sokongan & pertanyaan pelanggan";
    default:
      return "Akses berdasarkan kebenaran peranan";
  }
}
