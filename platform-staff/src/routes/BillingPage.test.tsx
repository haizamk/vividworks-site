// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse, PlatformRole } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";

const apiMocks = vi.hoisted(() => ({
  paginated: vi.fn().mockImplementation((path: string) => {
    if (path === "/tenants") {
      return Promise.resolve({
        data: [{ id: "t-1", name: "Nizam Digital Solution", slug: "nizam-digital", status: "active" }],
        meta: { current_page: 1, last_page: 1, per_page: 100, total: 1 },
      });
    }
    if (path === "/tenants/t-1/subscriptions") {
      return Promise.resolve({
        data: [
          {
            id: "sub-1",
            plan_code: "grow",
            status: "active",
            payment_provider: "paypal_live",
            provider_subscription_id: "I-SUB-1",
            starts_at: "2026-12-01T00:00:00Z",
            ends_at: null,
            created_at: "2026-12-01T00:00:00Z",
          },
        ],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      });
    }
    return Promise.resolve({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
    });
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
  post: vi.fn().mockResolvedValue({ data: { status: "ended" } }),
  put: vi.fn(),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMocks,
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

function renderBilling() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <BillingPage />
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("BillingPage role gates & Fasa G redesign", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("SUPER_ADMIN sees plan catalog section with Live tab and zero 'Tenant' UI text", async () => { // pragma: allowlist secret
    setRole("SUPER_ADMIN"); // pragma: allowlist secret
    renderBilling();
    expect(screen.getByRole("heading", { name: /Katalog pelan & harga/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Live \(prod\)/i })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /^Simpan$/i }).length).toBeGreaterThan(0);
    });
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);
  });

  it("BILLING_ADMIN sees Sandbox tab and uses ConfirmDialog for end_active", async () => { // pragma: allowlist secret
    setRole("BILLING_ADMIN"); // pragma: allowlist secret
    renderBilling();
    expect(screen.getByRole("button", { name: /^Sandbox$/i })).toBeTruthy();

    fireEvent.change(await screen.findByLabelText(/Pilih Akaun Perniagaan/i), {
      target: { value: "t-1" },
    });
    const endBtn = await screen.findByRole("button", { name: /end_active \(local only\)/i });
    expect(screen.getByRole("button", { name: /Naik \/ Turun Taraf Pelan/i })).toBeTruthy();
    fireEvent.click(endBtn);

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/TIDAK membatalkan bil berulang di PayPal/i)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /Ya, Tamatkan Tempatan/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith(
        "/tenants/t-1/subscriptions/adjust",
        expect.objectContaining({ operation: "end_active" }),
      );
    });
  });

  it("ops role has read-only billing (no live write permission)", async () => {
    setRole("ADMIN"); // pragma: allowlist secret
    renderBilling();
    expect(await screen.findByRole("heading", { name: /Katalog pelan & harga/i })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Simpan$/i })).toBeNull();
    expect(screen.queryByText(/end_active \(local only\)/i)).toBeNull();
    expect(screen.queryByRole("button", { name: /Naik \/ Turun Taraf Pelan/i })).toBeNull();
  });
});
