// pragma: allowlist secret
import { describe, expect, it } from "vitest";
import {
  auditEndpoint,
  canSeeNavItem,
  hasPermission,
  NAV_ITEMS,
  visibleNav,
} from "./platformStaffPermissions"; // pragma: allowlist secret
import { permissionsForRole } from "./rolePermissionFixtures";

function meFor(role: (typeof roles)[number]) {
  return {
    user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
    staff: { id: "s1", platform_role: role, status: "active" },
    permissions: permissionsForRole(role),
  };
}

const roles = ["SUPER_ADMIN", "ADMIN", "BILLING_ADMIN", "SUPPORT"] as const; // pragma: allowlist secret

/** K5 checklist §2 — nav/permission expectations (automated, no staging). */
describe("role navigation matrix", () => {
  it.each(roles)("exposes overview for %s", (role) => {
    const me = meFor(role);
    const overview = NAV_ITEMS.find((n) => n.to === "/")!;
    expect(canSeeNavItem(me, overview)).toBe(true);
  });

  it("SUPER_ADMIN (SA-2–SA-8) sees primary nav and billing controls", () => { // pragma: allowlist secret
    const me = meFor("SUPER_ADMIN"); // pragma: allowlist secret
    for (const path of ["/staff", "/users", "/tenants", "/projects", "/billing", "/payments", "/inquiries", "/audit"]) {
      expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === path)!)).toBe(true);
    }
    expect(hasPermission(me, "billing.webhooks.replay")).toBe(true);
    expect(hasPermission(me, "billing.catalog.live.write")).toBe(true);
    expect(auditEndpoint(me)).toBe("/audit-events");
  });

  it("ops role AD-2–AD-7 staff read, inquiries export, no staff.manage", () => {
    const me = meFor("ADMIN"); // pragma: allowlist secret
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/staff")!)).toBe(true);
    expect(hasPermission(me, "staff.manage")).toBe(false);
    expect(hasPermission(me, "inquiries.export")).toBe(true);
    expect(hasPermission(me, "billing.catalog.sandbox.write")).toBe(false);
    expect(auditEndpoint(me)).toBe("/audit-events");
    expect(hasPermission(me, "billing.webhooks.replay")).toBe(false);
  });

  it("BILLING_ADMIN (BI-2–BI-6) billing nav only; sandbox not live catalog", () => { // pragma: allowlist secret
    const me = meFor("BILLING_ADMIN"); // pragma: allowlist secret
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/inquiries")!)).toBe(false);
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/staff")!)).toBe(false);
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/audit")!)).toBe(false);
    expect(hasPermission(me, "subscriptions.manage")).toBe(true);
    expect(hasPermission(me, "billing.catalog.sandbox.write")).toBe(true);
    expect(hasPermission(me, "billing.catalog.live.write")).toBe(false);
    expect(hasPermission(me, "users.manage")).toBe(false);
    expect(visibleNav(me).some((n) => n.to === "/billing")).toBe(true);
    expect(visibleNav(me).some((n) => n.to === "/payments")).toBe(true);
  });

  it("SUPPORT (SU-2–SU-5) inquiries read-only export; support audit; no payments", () => {
    const me = meFor("SUPPORT");
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/inquiries")!)).toBe(true);
    expect(hasPermission(me, "inquiries.export")).toBe(false);
    expect(canSeeNavItem(me, NAV_ITEMS.find((n) => n.to === "/payments")!)).toBe(false);
    expect(auditEndpoint(me)).toBe("/audit-events/support");
    expect(hasPermission(me, "audit.full")).toBe(false);
    expect(hasPermission(me, "users.manage")).toBe(false);
  });
});