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
    get: vi.fn().mockResolvedValue({
      data: [
        {
          plan_code: "starter",
          display_name: "Starter",
          currency: "MYR",
          prices: { monthly: "0.00", yearly: null, two_years: null, three_years: null },
        },
        {
          plan_code: "grow",
          display_name: "Grow",
          currency: "MYR",
          prices: {
            monthly: "49.90",
            yearly: "490.00",
            two_years: "900.00",
            three_years: "1500.00",
          },
        },
        {
          plan_code: "pro",
          display_name: "Pro",
          currency: "MYR",
          prices: {
            monthly: "99.90",
            yearly: "999.00",
            two_years: "1800.00",
            three_years: "2500.00",
          },
        },
      ],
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

  it("SUPER_ADMIN sees plan catalog section with Live tab", () => { // pragma: allowlist secret
    setRole("SUPER_ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(screen.getByRole("heading", { name: /Katalog pelan & harga/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Live \(prod\)/i })).toBeTruthy();
  });

  it("BILLING_ADMIN sees Sandbox tab for catalog edit", () => { // pragma: allowlist secret
    setRole("BILLING_ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(screen.getByRole("button", { name: /^Sandbox$/i })).toBeTruthy();
  });

  it("ops role has read-only billing (no live write permission)", async () => {
    setRole("ADMIN"); // pragma: allowlist secret
    render(<BillingPage />);
    expect(await screen.findByRole("heading", { name: /Katalog pelan & harga/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Simpan$/i })).toBeNull();
    expect(screen.queryByText(/end_active \(local only\)/i)).toBeNull();
  });
});