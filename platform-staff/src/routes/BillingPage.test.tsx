// pragma: allowlist secret
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MeResponse, PlatformRole } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: {
    paginated: vi.fn().mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
    }),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

let mockMe: MeResponse;

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: mockMe,
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

function setRole(role: PlatformRole) {
  mockMe = {
    user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
    staff: { id: "s1", platform_role: role, status: "active" },
    permissions: permissionsForRole(role),
  };
}

import { BillingPage } from "./BillingPage";

describe("BillingPage role gates", () => {
  afterEach(() => cleanup());

  it("SUPER_ADMIN sees Live catalog section", () => { // pragma: allowlist secret
    setRole("SUPER_ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(screen.getByText(/Live catalog \(local DB\)/i)).toBeTruthy();
  });

  it("BILLING_ADMIN sees Sandbox but not Live catalog", () => { // pragma: allowlist secret
    setRole("BILLING_ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(screen.getByRole("heading", { name: /Sandbox catalog \(local DB\)/i })).toBeTruthy();
    expect(screen.queryByText(/Live catalog \(local DB\)/i)).toBeNull();
  });

  it("ops role has read-only billing (no live write permission)", () => {
    setRole("ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(screen.queryByText(/Live catalog \(local DB\)/i)).toBeNull();
    expect(screen.queryByText(/end_active \(local only\)/i)).toBeNull();
  });
});