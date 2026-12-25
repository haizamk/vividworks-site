// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminShellLayout } from "@/components/layout/AdminShellLayout";
import { ToastProvider } from "@/components/ui";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { OverviewPage } from "./OverviewPage";

const apiGet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: {
    get: apiGet,
  },
}));

const MOCK_ME: MeResponse = {
  user: {
    id: "u-admin",
    email: "admin@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-admin",
    platform_role: "SUPER_ADMIN",
    status: "active",
  },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: MOCK_ME,
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

const SAMPLE_OVERVIEW = {
  data: {
    period_days: 30 as const,
    generated_at: "2026-12-25T10:00:00Z",
    permissions: { users: true, tenants: true, projects: true },
    customers: {
      total: 12,
      active: 10,
      inactive: 2,
      unverified_email: 1,
      new_in_period: 4,
      series: [
        { date: "2026-12-23", label: "23 Dis", count: 1 },
        { date: "2026-12-24", label: "24 Dis", count: 2 },
        { date: "2026-12-25", label: "25 Dis", count: 1 },
      ],
    },
    business_accounts: {
      total: 8,
      active: 7,
      suspended: 1,
      closed: 0,
    },
    websites: {
      total: 9,
      published: 5,
      draft: 4,
      failed_generation: 1,
      new_in_period: 3,
      series: [
        { date: "2026-12-23", label: "23 Dis", count: 0 },
        { date: "2026-12-24", label: "24 Dis", count: 2 },
        { date: "2026-12-25", label: "25 Dis", count: 1 },
      ],
    },
    pending_actions: [
      {
        key: "draft_websites",
        label: "Laman Web belum diterbitkan (Draf)",
        count: 4,
        href: "/projects",
        action_label: "Urus Laman Web",
        tone: "cyan" as const,
      },
    ],
    recent_customers: [
      {
        id: "cust-1",
        name: "Aisyah Bakery",
        email: "aisyah@contoh.my",
        account_status: "active",
        email_verified: true,
        created_at: "2026-12-24T08:00:00Z",
        business_account: {
          id: "ten-1",
          name: "Aisyah Digital",
          status: "active",
        },
        business_accounts_count: 1,
        websites_count: 2,
        published_websites_count: 1,
        draft_websites_count: 1,
      },
    ],
  },
};

function renderOverview() {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<AdminShellLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="users" element={<div>Senarai Pelanggan</div>} />
            <Route path="users/:id" element={<div>Butiran Pelanggan</div>} />
            <Route path="tenants" element={<div>Senarai Akaun Perniagaan</div>} />
            <Route path="tenants/:id" element={<div>Butiran Akaun Perniagaan</div>} />
            <Route path="projects" element={<div>Senarai Laman Web</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("Fasa C Ringkasan Admin & Global Search", () => {
  beforeEach(() => {
    apiGet.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders real customer, business account, and website metrics without revenue/billing KPIs or 'Tenant'", async () => {
    apiGet.mockImplementation((path: string) => {
      if (path === "/overview") return Promise.resolve(SAMPLE_OVERVIEW);
      return Promise.resolve({
        data: { query: "", customers: [], business_accounts: [], websites: [] },
      });
    });

    renderOverview();

    await waitFor(() => expect(screen.getByText("12")).toBeTruthy());
    expect(screen.getByText("Jumlah Pelanggan")).toBeTruthy();
    expect(screen.getByText("Pelanggan Baharu")).toBeTruthy();
    expect(screen.getByText("Jumlah Laman Web")).toBeTruthy();
    expect(screen.getAllByText("Perlu Tindakan Admin").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Aisyah Bakery").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Aisyah Digital").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("1 Diterbitkan").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("1 Draf").length).toBeGreaterThanOrEqual(1);

    // Ensure no revenue / commercial KPIs appear on OverviewPage
    const main = screen.getByRole("main");
    expect(main.textContent).not.toMatch(/Hasil Bulan Ini/i);
    expect(main.textContent).not.toMatch(/RM\s?\d/);
    expect(main.textContent).not.toMatch(/\btenant\b/i);

    // Period filter calls /overview with days=7
    fireEvent.click(within(main).getByText("7 Hari"));
    await waitFor(() =>
      expect(apiGet).toHaveBeenCalledWith("/overview", { days: 7 }),
    );

    // Chart tab toggles to Laman Web
    fireEvent.click(within(main).getByText("Laman Web", { selector: "button" }));
    expect(within(main).getByText(/Laman Web Baharu:/i)).toBeTruthy();
  }, 15000);

  it("handles API error with retry and shows access denied when no customer/website permissions", async () => {
    apiGet.mockRejectedValueOnce({ message: "Pelayan tergendala", status: 500 });
    renderOverview();

    await waitFor(() => expect(screen.getByText("Pelayan tergendala")).toBeTruthy());
    apiGet.mockResolvedValueOnce({
      data: {
        period_days: 30,
        generated_at: "2026-12-25T10:00:00Z",
        permissions: { users: false, tenants: false, projects: false },
        customers: null,
        business_accounts: null,
        websites: null,
        pending_actions: [],
        recent_customers: [],
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cuba semula" }));
    await waitFor(() =>
      expect(screen.getByText(/Tiada Akses Ringkasan Pelanggan/i)).toBeTruthy(),
    );
  });

  it("wires live global search for Pelanggan, Akaun Perniagaan, and Laman Web", async () => {
    apiGet.mockImplementation((path: string) => {
      if (path === "/overview") return Promise.resolve(SAMPLE_OVERVIEW);
      if (path === "/search") {
        return Promise.resolve({
          data: {
            query: "aisyah",
            customers: [
              {
                id: "cust-1",
                name: "Aisyah Bakery",
                email: "aisyah@contoh.my",
                account_status: "active",
                href: "/users/cust-1",
              },
            ],
            business_accounts: [
              {
                id: "ten-1",
                name: "Aisyah Digital",
                slug: "aisyah-digital",
                status: "active",
                href: "/tenants/ten-1",
              },
            ],
            websites: [
              {
                project_id: "proj-1",
                display_name: "Kedai Kek Aisyah",
                tenant_id: "ten-1",
                tenant_name: "Aisyah Digital",
                publication_status: "published",
                public_url: "https://kek-aisyah.gosme.my",
                href: "/projects?tenantId=ten-1",
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    renderOverview();
    await waitFor(() => expect(screen.getByText("Jumlah Pelanggan")).toBeTruthy());

    const input = screen.getByPlaceholderText("Cari modul, pelanggan…");
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "aisyah" } });

    await waitFor(() => {
      const panel = screen.getByRole("region", { name: "Hasil carian modul" });
      expect(within(panel).getByText("aisyah@contoh.my")).toBeTruthy();
      expect(within(panel).getByText("aisyah-digital")).toBeTruthy();
      expect(within(panel).getByText("Kedai Kek Aisyah")).toBeTruthy();
      expect(within(panel).getByText("https://kek-aisyah.gosme.my")).toBeTruthy();
    });
  });
});
