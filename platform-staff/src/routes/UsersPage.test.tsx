// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { UserDetailPage, UsersPage } from "./UsersPage";

const apiMocks = vi.hoisted(() => ({
  paginated: vi.fn(),
  get: vi.fn(),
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
      id: "u-nizam",
      name: "Mohd Nizam",
      email: "nizam@contoh.my",
      account_status: "active",
      email_verified: true,
      email_verified_at: "2026-12-10T09:00:00Z",
      created_at: "2026-12-09T09:00:00Z",
      tenant_count: 1,
      business_accounts_count: 1,
      websites_count: 2,
      published_websites_count: 1,
      draft_websites_count: 1,
      last_activity_at: "2026-12-20T09:00:00Z",
      is_protected_super_admin: false,
    },
    {
      id: "u-empty",
      name: "Akaun Kosong",
      email: "kosong@contoh.my",
      account_status: "suspended",
      email_verified: false,
      email_verified_at: null,
      created_at: "2026-12-12T09:00:00Z",
      tenant_count: 0,
      business_accounts_count: 0,
      websites_count: 0,
      published_websites_count: 0,
      draft_websites_count: 0,
      last_activity_at: null,
      is_protected_super_admin: false,
    },
    {
      id: "u-super",
      name: "Super Admin Utama",
      email: "vpsrush@gmail.com",
      account_status: "active",
      email_verified: true,
      email_verified_at: "2026-12-01T09:00:00Z",
      created_at: "2026-12-01T09:00:00Z",
      tenant_count: 0,
      business_accounts_count: 0,
      websites_count: 0,
      published_websites_count: 0,
      draft_websites_count: 0,
      last_activity_at: null,
      is_protected_super_admin: true,
    },
  ],
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 3,
  },
};

const BLOCKED_DETAIL = {
  data: {
    id: "u-nizam",
    name: "Mohd Nizam",
    email: "nizam@contoh.my",
    account_status: "active",
    email_verified: true,
    email_verified_at: "2026-12-10T09:00:00Z",
    created_at: "2026-12-09T09:00:00Z",
    tenant_count: 1,
    business_accounts_count: 1,
    is_protected_super_admin: false,
    can_edit_profile: true,
    tenant_memberships: [
      {
        membership_id: "m-1",
        tenant_id: "t-nizam",
        tenant_name: "Nizam Digital Solution",
        tenant_status: "active",
        role: "owner",
        joined_at: "2026-12-09T10:00:00Z",
        websites_count: 2,
      },
    ],
    websites: [
      {
        project_id: "proj_pub",
        public_id: "pub_1",
        display_name: "Nizam Web Live",
        tenant_id: "t-nizam",
        tenant_name: "Nizam Digital Solution",
        publication_status: "published" as const,
        public_url: "https://nizam.gosme.my",
        latest_generation_status: "completed",
        created_at: "2026-12-10T10:00:00Z",
        updated_at: "2026-12-11T10:00:00Z",
      },
      {
        project_id: "proj_draft",
        public_id: "pub_2",
        display_name: "Nizam Kempen Raya",
        tenant_id: "t-nizam",
        tenant_name: "Nizam Digital Solution",
        publication_status: "draft" as const,
        public_url: null,
        latest_generation_status: "completed",
        created_at: "2026-12-12T10:00:00Z",
        updated_at: "2026-12-12T10:00:00Z",
      },
    ],
    recent_activity: [
      {
        id: "act-1",
        action: "customer.user.created",
        actor_name: "Admin Sistem",
        actor_email: "admin@gosme.my",
        reason: null,
        created_at: "2026-12-09T09:00:00Z",
      },
    ],
    deletion_eligibility: {
      can_delete: false,
      is_protected_super_admin: false,
      blocking_reasons: [
        "Pelanggan mempunyai laman web aktif / diterbitkan.",
        "Pelanggan masih dikaitkan dengan Akaun Perniagaan. Gunakan Nyahaktifkan Akaun sebagai tindakan lalai.",
      ],
      counts: {
        business_accounts: 1,
        websites: 2,
        published_websites: 1,
        site_releases: 1,
        subscriptions: 0,
        payment_records: 0,
        support_tickets: 0,
        platform_staff: 0,
        audit_actor_events: 0,
      },
    },
  },
};

const ELIGIBLE_DETAIL = {
  data: {
    ...BLOCKED_DETAIL.data,
    id: "u-empty",
    name: "Akaun Kosong",
    email: "kosong@contoh.my",
    account_status: "suspended",
    email_verified: false,
    email_verified_at: null,
    tenant_count: 0,
    business_accounts_count: 0,
    tenant_memberships: [],
    websites: [],
    deletion_eligibility: {
      can_delete: true,
      is_protected_super_admin: false,
      blocking_reasons: [],
      counts: {
        business_accounts: 0,
        websites: 0,
        published_websites: 0,
        site_releases: 0,
        subscriptions: 0,
        payment_records: 0,
        support_tickets: 0,
        platform_staff: 0,
        audit_actor_events: 0,
      },
    },
  },
};

function renderRoutes(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/users" element={<UsersPage />} />
          <Route path="/users/:userId" element={<UserDetailPage />} />
          <Route path="/tenants/:tenantId" element={<div>Halaman Akaun Perniagaan</div>} />
          <Route path="/projects" element={<div>Halaman Laman Web</div>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("UsersPage & UserDetailPage (Fasa D)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = ADMIN_ME;
    apiMocks.paginated.mockResolvedValue(SAMPLE_LIST);
    apiMocks.get.mockImplementation((path: string) => {
      if (path === "/users/u-nizam") return Promise.resolve(BLOCKED_DETAIL);
      if (path === "/users/u-empty") return Promise.resolve(ELIGIBLE_DETAIL);
      return Promise.reject(new Error("Unexpected GET " + path));
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders customer directory with real counts, filters, and zero 'Tenant' UI text", async () => {
    renderRoutes("/users");

    await waitFor(() => {
      expect(screen.getAllByText("Mohd Nizam").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText("nizam@contoh.my").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1 Diterbitkan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1 Draf").length).toBeGreaterThan(0);
    expect(screen.getAllByText("E-mel Disahkan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Belum Disahkan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Super Admin").length).toBeGreaterThan(0);
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    fireEvent.change(screen.getByPlaceholderText("Cari nama atau e-mel pelanggan…"), {
      target: { value: "nizam" },
    });
    await waitFor(() => {
      expect(apiMocks.paginated).toHaveBeenCalledWith(
        "/users",
        expect.objectContaining({ q: "nizam", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Penapis Status Akaun"), {
      target: { value: "suspended" },
    });
    await waitFor(() => {
      expect(apiMocks.paginated).toHaveBeenCalledWith(
        "/users",
        expect.objectContaining({ account_status: "suspended" }),
      );
    });
  });

  it("hides mutation actions for SUPPORT role and protected Super Admin rows", async () => {
    authState.current = SUPPORT_ME;
    renderRoutes("/users");

    await waitFor(() => {
      expect(screen.getAllByText("Mohd Nizam").length).toBeGreaterThan(0);
    });

    expect(screen.queryByRole("button", { name: /Tambah Pelanggan/i })).toBeNull();

    const menuButtons = screen.getAllByRole("button", { name: /Tindakan untuk Mohd Nizam/i });
    fireEvent.click(menuButtons[0]);
    expect(screen.getByRole("menuitem", { name: /Lihat Butiran/i })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /Nyahaktifkan Akaun/i })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Padam Pelanggan/i })).toBeNull();
  });

  it("creates a customer manually and shows duplicate email inline error", async () => {
    apiMocks.post
      .mockRejectedValueOnce({
        message: "E-mel ini sudah didaftarkan.",
        status: 422,
        fields: { email: ["E-mel ini sudah didaftarkan."] },
      })
      .mockResolvedValueOnce({
        data: {
          id: "u-new",
          name: "Faris Hamdan",
          email: "faris@contoh.my",
          account_status: "active",
          email_verified: false,
        },
      });

    renderRoutes("/users");
    await waitFor(() => {
      expect(screen.getAllByText("Mohd Nizam").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Tambah Pelanggan/i }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText(/Nama Penuh/i), {
      target: { value: "Faris Hamdan" },
    });
    fireEvent.change(within(dialog).getByLabelText(/E-mel Pelanggan/i), {
      target: { value: "nizam@contoh.my" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Kata Laluan Awal/i), {
      target: { value: "StrongPass123!" },
    });

    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Akaun Pelanggan/i }));
    await waitFor(() => {
      expect(within(dialog).getAllByText("E-mel ini sudah didaftarkan.").length).toBeGreaterThan(0);
    });

    fireEvent.change(within(dialog).getByLabelText(/E-mel Pelanggan/i), {
      target: { value: "faris@contoh.my" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Akaun Pelanggan/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenLastCalledWith("/users", {
        name: "Faris Hamdan",
        email: "faris@contoh.my",
        password: "StrongPass123!",
        mark_email_verified: false,
        send_verification_email: true,
      });
    });
    await waitFor(() => {
      expect(screen.getAllByText(/Pelanggan berjaya ditambah/i).length).toBeGreaterThan(0);
    });
  });

  it("renders customer detail relationships, blocks unsafe deletion, and allows deactivate", async () => {
    apiMocks.post.mockResolvedValue({ data: { id: "u-nizam", account_status: "suspended" } });

    // Regular ADMIN keeps suspend/view but does NOT see Padam Kekal
    authState.current = ADMIN_ME;
    const { unmount } = renderRoutes("/users/u-nizam");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Mohd Nizam" })).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: /Padam Kekal/i })).toBeNull();
    unmount();

    authState.current = SUPER_ADMIN_ME;
    renderRoutes("/users/u-nizam");

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Mohd Nizam" })).toBeTruthy();
    });

    expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Lihat Akaun Perniagaan/i }).getAttribute("href")).toBe(
      "/tenants/t-nizam",
    );
    expect(screen.getByText("Nizam Web Live")).toBeTruthy();
    expect(screen.getByText("Nizam Kempen Raya")).toBeTruthy();
    expect(screen.getByText("Diterbitkan")).toBeTruthy();
    expect(screen.getByText("Draf")).toBeTruthy();
    expect(screen.getByText("Akaun pelanggan dicipta")).toBeTruthy();
    expect(screen.queryByText(/Pembayaran|Akaunting|PayPal/i)).toBeNull();
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    // Safe delete blocked
    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const blockedDialog = screen.getByRole("dialog");
    expect(within(blockedDialog).getByText(/Pemadaman Kekal Disekat/i)).toBeTruthy();
    expect(
      within(blockedDialog).getByText(/Pelanggan mempunyai laman web aktif/i),
    ).toBeTruthy();

    // Offers Deactivate instead
    fireEvent.click(within(blockedDialog).getByRole("button", { name: /Nyahaktifkan Sebaliknya/i }));
    const suspendDialog = screen.getByRole("dialog");
    fireEvent.click(within(suspendDialog).getByRole("button", { name: /Nyahaktifkan Akaun/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith(
        "/users/u-nizam/suspend",
        expect.objectContaining({ reason: expect.any(String) }),
      );
    });
  });

  it("allows safe permanent deletion for eligible empty customer for SUPER_ADMIN only after email confirmation", async () => {
    apiMocks.delete.mockResolvedValue({
      message: "Akaun pelanggan telah dipadam secara kekal.",
      deleted_user_id: "u-empty",
    });
    authState.current = SUPER_ADMIN_ME;

    renderRoutes("/users/u-empty");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Akaun Kosong" })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const dialog = screen.getByRole("dialog");
    const confirmBtn = within(dialog).getByRole("button", { name: /Padam Kekal/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.change(within(dialog).getByPlaceholderText("kosong@contoh.my"), {
      target: { value: "kosong@contoh.my" },
    });
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(apiMocks.delete).toHaveBeenCalledWith(
        "/users/u-empty",
        expect.objectContaining({ reason: expect.any(String) }),
      );
    });
  });
});
