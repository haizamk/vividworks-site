// pragma: allowlist secret
import type { MeResponse } from "./platformStaffTypes";

export type NavItem = {
  to: string;
  label: string;
  /** Any listed permission grants visibility (empty = all authenticated staff). */
  anyOf: string[];
};

export const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Overview", anyOf: [] },
  { to: "/staff", label: "Staff & Access", anyOf: ["staff.view", "staff.manage"] },
  { to: "/users", label: "Users", anyOf: ["users.view"] },
  { to: "/tenants", label: "Tenants", anyOf: ["tenants.view"] },
  { to: "/projects", label: "Projects", anyOf: ["projects.view"] },
  { to: "/billing", label: "Billing", anyOf: ["subscriptions.view", "payment_transactions.view", "billing.webhooks.view"] },
  { to: "/payments", label: "Payments", anyOf: ["payment_transactions.view"] },
  { to: "/audit", label: "Activity Log", anyOf: ["audit.full", "audit.support_filtered"] },
  { to: "/inquiries", label: "Inquiries", anyOf: ["inquiries.view"] },
];

export function hasPermission(me: MeResponse | null, permission: string): boolean {
  if (!me) return false;
  return me.permissions.includes(permission);
}

export function canSeeNavItem(me: MeResponse | null, item: NavItem): boolean {
  if (!me) return false;
  if (item.anyOf.length === 0) return true;
  return item.anyOf.some((p) => me.permissions.includes(p));
}

export function visibleNav(me: MeResponse | null): NavItem[] {
  return NAV_ITEMS.filter((item) => canSeeNavItem(me, item));
}

export function auditEndpoint(me: MeResponse | null): "/audit-events" | "/audit-events/support" | null {
  if (hasPermission(me, "audit.full")) return "/audit-events";
  if (hasPermission(me, "audit.support_filtered")) return "/audit-events/support";
  return null;
}