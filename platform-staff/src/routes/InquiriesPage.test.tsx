// pragma: allowlist secret
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MeResponse, PlatformRole } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { canSeeNavItem, NAV_ITEMS } from "@/lib/platformStaffPermissions";

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: {
    paginated: vi.fn().mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 25, total: 0 },
    }),
  },
}));

let mockMe: MeResponse;

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({ me: mockMe, loading: false, error: null, refresh: async () => {}, login: async () => {}, logout: async () => {} }),
}));

function setRole(role: PlatformRole) {
  mockMe = {
    user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
    staff: { id: "s1", platform_role: role, status: "active" },
    permissions: permissionsForRole(role),
  };
}

import { InquiriesPage } from "./InquiriesPage";

describe("InquiriesPage", () => {
  afterEach(() => cleanup());

  it("shows export for ops role", () => {
    setRole("ADMIN"); // pragma: allowlist secret
    render(<InquiriesPage />);
    expect(screen.getByRole("button", { name: /Export CSV/i })).toBeTruthy();
  });

  it("hides export for SUPPORT", () => {
    setRole("SUPPORT");
    render(<InquiriesPage />);
    expect(screen.queryByRole("button", { name: /Export CSV/i })).toBeNull();
  });
});

describe("inquiries nav", () => {
  it("BILLING_ADMIN cannot see inquiries nav", () => { // pragma: allowlist secret
    const me: MeResponse = {
      user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: "BILLING_ADMIN", status: "active" }, // pragma: allowlist secret
      permissions: permissionsForRole("BILLING_ADMIN"), // pragma: allowlist secret
    };
    const item = NAV_ITEMS.find((n) => n.to === "/inquiries")!;
    expect(canSeeNavItem(me, item)).toBe(false);
  });
});