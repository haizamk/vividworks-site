// pragma: allowlist secret
import { describe, expect, it } from "vitest";
import {
  auditEndpoint,
  canSeeNavItem,
  hasPermission,
  NAV_ITEMS,
} from "./platformStaffPermissions";
import type { MeResponse } from "./platformStaffTypes";

function me(permissions: string[], role: MeResponse["staff"]["platform_role"] = "ADMIN"): MeResponse { // pragma: allowlist secret
  return {
    user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
    staff: { id: "s1", platform_role: role, status: "active" },
    permissions,
  };
}

describe("platformStaffPermissions", () => {
  it("hides payments from SUPPORT", () => {
    const support = me(["users.view", "subscriptions.view", "audit.support_filtered"], "SUPPORT");
    const pay = NAV_ITEMS.find((n) => n.to === "/payments")!;
    expect(canSeeNavItem(support, pay)).toBe(false);
  });

  it("shows support audit endpoint only", () => {
    const support = me(["audit.support_filtered"], "SUPPORT");
    expect(auditEndpoint(support)).toBe("/audit-events/support");
    expect(auditEndpoint(me(["audit.full"]))).toBe("/audit-events");
  });

  it("hides staff from BILLING_ADMIN", () => { // pragma: allowlist secret
    const billing = me(["subscriptions.view", "payment_transactions.view"], "BILLING_ADMIN"); // pragma: allowlist secret
    const staff = NAV_ITEMS.find((n) => n.to === "/staff")!;
    expect(canSeeNavItem(billing, staff)).toBe(false);
  });

  it("hides audit from BILLING_ADMIN", () => { // pragma: allowlist secret
    const billing = me(["subscriptions.view", "payment_transactions.view"], "BILLING_ADMIN"); // pragma: allowlist secret
    const audit = NAV_ITEMS.find((n) => n.to === "/audit")!;
    expect(canSeeNavItem(billing, audit)).toBe(false);
    expect(auditEndpoint(billing)).toBeNull();
  });

  it("shows staff read to ops role with staff.view only", () => {
    const opsUser = me(["staff.view", "users.view", "audit.full"], "ADMIN"); // pragma: allowlist secret
    const staff = NAV_ITEMS.find((n) => n.to === "/staff")!;
    expect(canSeeNavItem(opsUser, staff)).toBe(true);
    expect(hasPermission(opsUser, "staff.manage")).toBe(false);
  });

  it("shows payments to SUPER_ADMIN with payment_transactions.view", () => { // pragma: allowlist secret
    const sa = me(["payment_transactions.view", "billing.webhooks.replay"], "SUPER_ADMIN"); // pragma: allowlist secret
    const payments = NAV_ITEMS.find((n) => n.to === "/payments")!;
    expect(canSeeNavItem(sa, payments)).toBe(true);
    expect(hasPermission(sa, "billing.webhooks.replay")).toBe(true);
  });

  it("shows ai-routing only to active SUPER_ADMIN", () => {
    const aiRouting = NAV_ITEMS.find((n) => n.to === "/ai-routing")!;
    expect(canSeeNavItem(me([], "SUPER_ADMIN"), aiRouting)).toBe(true);
    expect(canSeeNavItem(me(["staff.manage", "audit.full"], "ADMIN"), aiRouting)).toBe(false);
    expect(canSeeNavItem(me(["subscriptions.view"], "BILLING_ADMIN"), aiRouting)).toBe(false);
    expect(canSeeNavItem(me(["users.view"], "SUPPORT"), aiRouting)).toBe(false);
  });

  it("shows databases only to active SUPER_ADMIN", () => {
    const databases = NAV_ITEMS.find((n) => n.to === "/databases")!;
    expect(canSeeNavItem(me([], "SUPER_ADMIN"), databases)).toBe(true);
    expect(canSeeNavItem(me(["staff.manage", "audit.full"], "ADMIN"), databases)).toBe(false);
    expect(canSeeNavItem(me(["subscriptions.view"], "BILLING_ADMIN"), databases)).toBe(false);
    expect(canSeeNavItem(me(["users.view"], "SUPPORT"), databases)).toBe(false);
  });
});