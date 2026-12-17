// pragma: allowlist secret
import type { PlatformRole } from "./platformStaffTypes";

/** Mirrors `PlatformRole::permissions()` in Laravel for frontend tests. */
export function permissionsForRole(role: PlatformRole): string[] {
  const all = [
    "staff.manage",
    "staff.view",
    "users.view",
    "users.manage",
    "tenants.view",
    "tenants.manage",
    "projects.view",
    "projects.manage",
    "subscriptions.view",
    "subscriptions.manage",
    "payment_transactions.view",
    "payment_transactions.mutate",
    "billing.catalog.sandbox.write",
    "billing.catalog.live.write",
    "billing.webhooks.view",
    "billing.webhooks.replay",
    "inquiries.view",
    "inquiries.export",
    "audit.full",
    "audit.support_filtered",
    "system.health.view",
  ];
  switch (role) {
    case "SUPER_ADMIN": // pragma: allowlist secret
      return all;
    case "ADMIN": // pragma: allowlist secret
      return [
        "staff.view",
        "users.view",
        "users.manage",
        "tenants.view",
        "tenants.manage",
        "projects.view",
        "projects.manage",
        "subscriptions.view",
        "payment_transactions.view",
        "billing.webhooks.view",
        "inquiries.view",
        "inquiries.export",
        "audit.full",
        "audit.support_filtered",
        "system.health.view",
      ];
    case "BILLING_ADMIN": // pragma: allowlist secret
      return [
        "users.view",
        "tenants.view",
        "projects.view",
        "subscriptions.view",
        "subscriptions.manage",
        "payment_transactions.view",
        "billing.catalog.sandbox.write",
        "billing.webhooks.view",
      ];
    case "SUPPORT":
      return [
        "users.view",
        "tenants.view",
        "projects.view",
        "subscriptions.view",
        "inquiries.view",
        "audit.support_filtered",
        "system.health.view",
      ];
  }
}