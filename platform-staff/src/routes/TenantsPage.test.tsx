// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { TenantDetailPage, TenantsPage } from "./TenantsPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  paginated: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}));

const authState = vi.hoisted(() => ({
  current: null as MeResponse | null,
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMocks,
}));

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: authState.current,
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

const SUPER_ADMIN_ME: MeResponse = {
  user: {
    id: "u-super",
    email: "super@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-super",
    platform_role: "SUPER_ADMIN",
    status: "active",
    is_protected_super_admin: true,
  },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

const ADMIN_ME: MeResponse = {
  user: {
    id: "u-admin",
    email: "admin@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-admin",
    platform_role: "ADMIN",
    status: "active",
  },
  permissions: permissionsForRole("ADMIN"),
};

const SUPPORT_ME: MeResponse = {
  user: {
    id: "u-support",
    email: "support@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-support",
    platform_role: "SUPPORT",
    status: "active",
  },
  permissions: permissionsForRole("SUPPORT"),
};

const SAMPLE_LIST = {
  data: [
    {
      id: "t-nizam",
      name: "Nizam Digital Solution",
      slug: "nizam-digital",
      status: "active",
      created_at: "2026-12-09T09:00:00Z",
      updated_at: "2026-12-20T09:00:00Z",
      membership_count: 1,
      owner: { id: "u-nizam", name: "Mohd Nizam", email: "nizam@contoh.my", account_status: "active" },
      websites_count: 2,
      published_websites_count: 1,
      last_activity_at: "2026-12-20T09:00:00Z",
    },
    {
      id: "t-empty",
      name: "Akaun Kosong",
      slug: "akaun-kosong",
      status: "closed",
      created_at: "2026-12-12T09:00:00Z",
      updated_at: "2026-12-12T09:00:00Z",
      membership_count: 1,
      owner: { id: "u-faris", name: "Ahmad Faris", email: "faris@contoh.my", account_status: "active" },
      websites_count: 0,
      published_websites_count: 0,
      last_activity_at: null,
    },
  ],
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 2,
  },
};

const BLOCKED_DETAIL = {
  data: {
    ...SAMPLE_LIST.data[0],
    members: [
      {
        id: "m-1",
        user_id: "u-nizam",
        name: "Mohd Nizam",
        email: "nizam@contoh.my",
        account_status: "active",
        email_verified: true,
        role: "owner",
        joined_at: "2026-12-09T09:00:00Z",
      },
    ],
    websites: [
      {
        project_id: "proj_live",
        display_name: "Nizam Web Live",
        publication_status: "published" as const,
        public_url: "https://nizam-digital.gosme.my",
        created_at: "2026-12-10T09:00:00Z",
      },
    ],
    recent_activity: [
      {
        id: "ev-1",
        action: "tenant.created",
        actor_name: "Admin Sistem",
        actor_email: "admin@gosme.my",
        previous_status: null,
        new_status: null,
        reason: null,
        created_at: "2026-12-09T09:00:00Z",
      },
    ],
    deletion_eligibility: {
      can_delete: false,
      blocking_reasons: [
        "Akaun Perniagaan masih mempunyai rekod projek / laman web berkaitan.",
      ],
      counts: {
        projects: 1,
        site_publications: 1,
        site_releases: 1,
        subscriptions: 1,
        billing_checkout_sessions: 0,
        billing_recurring_consents: 0,
        support_tickets: 0,
        hosting_usage: 0,
        media_assets: 0,
      },
    },
  },
};

const EMPTY_DETAIL = {
  data: {
    ...SAMPLE_LIST.data[1],
    members: [],
    websites: [],
    recent_activity: [],
    deletion_eligibility: {
      can_delete: true,
      blocking_reasons: [],
      counts: {
        projects: 0,
        site_publications: 0,
        site_releases: 0,
        subscriptions: 0,
        billing_checkout_sessions: 0,
        billing_recurring_consents: 0,
        support_tickets: 0,
        hosting_usage: 0,
        media_assets: 0,
      },
    },
  },
};

function renderRoutes(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/tenants" element={<TenantsPage />} />
          <Route path="/tenants/:tenantId" element={<TenantDetailPage />} />
          <Route path="/users/:userId" element={<div>Halaman Pelanggan</div>} />
          <Route path="/projects" element={<div>Halaman Laman Web</div>} />
          <Route path="/projects/:projectId" element={<div>Butiran Laman</div>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("TenantsPage & TenantDetailPage (Fasa F - Akaun Perniagaan)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = ADMIN_ME;
    apiMocks.paginated.mockImplementation((path: string) => {
      if (path === "/tenants") return Promise.resolve(SAMPLE_LIST);
      if (path === "/users") {
        return Promise.resolve({
          data: [{ id: "u-nizam", name: "Mohd Nizam", email: "nizam@contoh.my", account_status: "active" }],
          meta: { current_page: 1, last_page: 1, per_page: 100, total: 1 },
        });
      }
      return Promise.reject(new Error("Unexpected paginated " + path));
    });
    apiMocks.get.mockImplementation((path: string) => {
      if (path === "/tenants/t-nizam") return Promise.resolve(BLOCKED_DETAIL);
      if (path === "/tenants/t-empty") return Promise.resolve(EMPTY_DETAIL);
      return Promise.reject(new Error("Unexpected GET " + path));
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders Akaun Perniagaan directory with zero 'Tenant' UI text and supports filters", async () => {
    renderRoutes("/tenants");

    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText("Aktif").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ditutup").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1 Terbit").length).toBeGreaterThan(0);
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Status Akaun Perniagaan"), {
      target: { value: "closed" },
    });
    await waitFor(() => {
      expect(apiMocks.paginated).toHaveBeenCalledWith(
        "/tenants",
        expect.objectContaining({ status: "closed", page: 1 }),
      );
    });
  });

  it("hides mutation actions for SUPPORT role", async () => {
    authState.current = SUPPORT_ME;
    renderRoutes("/tenants");

    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    });

    expect(screen.queryByRole("button", { name: /Tambah Akaun/i })).toBeNull();
    const menuButtons = screen.getAllByRole("button", { name: /Tindakan untuk Nizam Digital Solution/i });
    fireEvent.click(menuButtons[0]);
    expect(screen.getByRole("menuitem", { name: /Lihat Butiran/i })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /Gantung Akaun/i })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Padam Akaun/i })).toBeNull();
  });

  it("creates a business account manually and surfaces duplicate slug error", async () => {
    apiMocks.post
      .mockRejectedValueOnce({
        message: "Slug Akaun Perniagaan ini sudah digunakan.",
        status: 422,
        fields: { slug: ["Slug Akaun Perniagaan ini sudah digunakan."] },
      })
      .mockResolvedValueOnce({
        data: { id: "t-new", name: "Kafe Farhan", slug: "kafe-farhan", status: "active" },
      });

    renderRoutes("/tenants");
    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Tambah Akaun/i }));
    const dialog = screen.getByRole("dialog");

    await waitFor(() => {
      const ownerSelect = within(dialog).getByLabelText(/Pemilik/i) as HTMLSelectElement;
      expect(ownerSelect.value).toBe("u-nizam");
    });

    fireEvent.change(within(dialog).getByLabelText(/Nama Akaun Perniagaan/i), {
      target: { value: "Kafe Farhan" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Slug Pengecam/i), {
      target: { value: "nizam-digital" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Akaun Perniagaan/i }));

    await waitFor(() => {
      expect(within(dialog).getAllByText(/Slug Akaun Perniagaan ini sudah digunakan/i).length).toBeGreaterThan(0);
    });

    fireEvent.change(within(dialog).getByLabelText(/Slug Pengecam/i), {
      target: { value: "kafe-farhan" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Akaun Perniagaan/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenLastCalledWith("/tenants", {
        name: "Kafe Farhan",
        slug: "kafe-farhan",
        owner_user_id: "u-nizam",
      });
    });
    await waitFor(() => {
      expect(screen.getAllByText(/Akaun Perniagaan berjaya ditambah/i).length).toBeGreaterThan(0);
    });
  });

  it("renders detail view with owner, websites, activity, hides delete for ADMIN, blocks unsafe delete for SUPER_ADMIN, and suspends", async () => {
    apiMocks.patch.mockResolvedValue({ data: { id: "t-nizam", status: "suspended" } });

    authState.current = ADMIN_ME;
    const { unmount } = renderRoutes("/tenants/t-nizam");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Nizam Digital Solution" })).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: /Padam Kekal/i })).toBeNull();
    unmount();

    authState.current = SUPER_ADMIN_ME;
    renderRoutes("/tenants/t-nizam");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Nizam Digital Solution" })).toBeTruthy();
    });

    expect(screen.getByRole("link", { name: /Lihat Pelanggan/i }).getAttribute("href")).toBe("/users/u-nizam");
    expect(screen.getByRole("link", { name: /Nizam Web Live/i }).getAttribute("href")).toBe("/projects/proj_live");
    expect(screen.getByText("Akaun Perniagaan dicipta")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const blockedDialog = screen.getByRole("dialog");
    expect(within(blockedDialog).getByText(/Pemadaman Kekal Disekat/i)).toBeTruthy();
    fireEvent.click(within(blockedDialog).getByRole("button", { name: /Gantung Sebaliknya/i }));

    const suspendDialog = screen.getByRole("dialog");
    fireEvent.click(within(suspendDialog).getByRole("button", { name: /Sahkan: Digantung/i }));
    await waitFor(() => {
      expect(apiMocks.patch).toHaveBeenCalledWith(
        "/tenants/t-nizam",
        expect.objectContaining({ status: "suspended" }),
      );
    });
  });

  it("allows safe delete of eligible empty business account for SUPER_ADMIN only after exact name match", async () => {
    apiMocks.delete.mockResolvedValue({
      message: "Akaun Perniagaan telah dipadam secara kekal.",
      deleted_tenant_id: "t-empty",
    });
    authState.current = SUPER_ADMIN_ME;

    renderRoutes("/tenants/t-empty");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Akaun Kosong" })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const dialog = screen.getByRole("dialog");
    const confirmBtn = within(dialog).getByRole("button", { name: /Padam Kekal/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.change(within(dialog).getByPlaceholderText("Akaun Kosong"), {
      target: { value: "Akaun Kosong" },
    });
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(apiMocks.delete).toHaveBeenCalledWith(
        "/tenants/t-empty",
        expect.objectContaining({ reason: expect.any(String) }),
      );
    });
  });
});
