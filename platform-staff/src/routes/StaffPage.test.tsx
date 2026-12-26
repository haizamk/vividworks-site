// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse, StaffDetail, StaffItem } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { ROLE_DEFAULT_PERMISSIONS, TOTAL_PERMISSION_COUNT } from "@/lib/staffPermissionCatalog";
import { StaffPage } from "./StaffPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  put: vi.fn(),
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

const SUPER_ME: MeResponse = {
  user: {
    id: "u-sa",
    name: "Owner Super Admin",
    email: "owner@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: { id: "s-sa", platform_role: "SUPER_ADMIN", status: "active", is_protected_super_admin: true },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

const READONLY_ADMIN_ME: MeResponse = {
  user: {
    id: "u-adm",
    name: "Admin Baca Sahaja",
    email: "admin@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: { id: "s-adm", platform_role: "ADMIN", status: "active" },
  permissions: ["staff.view"],
};

const STAFF_ROWS: StaffItem[] = [
  {
    id: "s-sa",
    user_id: "u-sa",
    name: "Owner Super Admin",
    email: "owner@gosme.my",
    platform_role: "SUPER_ADMIN",
    status: "active",
    is_protected_super_admin: true,
    effective_permissions: ROLE_DEFAULT_PERMISSIONS.SUPER_ADMIN,
    permissions_count: TOTAL_PERMISSION_COUNT,
    has_custom_permissions: false,
    last_activity_at: "2026-12-25T10:00:00Z",
    created_at: "2026-11-01T08:00:00Z",
  },
  {
    id: "s-sup",
    user_id: "u-sup",
    name: "Aina Sokongan",
    email: "aina@gosme.my",
    platform_role: "SUPPORT",
    status: "active",
    is_protected_super_admin: false,
    effective_permissions: ROLE_DEFAULT_PERMISSIONS.SUPPORT,
    permissions_count: ROLE_DEFAULT_PERMISSIONS.SUPPORT.length,
    has_custom_permissions: false,
    last_activity_at: "2026-12-24T12:30:00Z",
    created_at: "2026-12-10T09:00:00Z",
  },
  {
    id: "s-bil",
    user_id: "u-bil",
    name: "Hafiz Bil",
    email: "hafiz@gosme.my",
    platform_role: "BILLING_ADMIN",
    status: "inactive",
    is_protected_super_admin: false,
    effective_permissions: ["accounting.view", "promotions.view"],
    permissions_count: 2,
    has_custom_permissions: true,
    last_activity_at: null,
    created_at: "2026-12-05T07:00:00Z",
  },
];

const LIST_RESPONSE = {
  data: STAFF_ROWS,
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 10,
    total: 3,
    summary: {
      total: 3,
      active: 2,
      inactive: 1,
      super_admins: 1,
      custom_permissions: 1,
    },
  },
};

function detailFor(item: StaffItem): { data: StaffDetail } {
  return {
    data: {
      ...item,
      role_default_permissions: ROLE_DEFAULT_PERMISSIONS[item.platform_role],
      created_by: { id: "u-sa", name: "Owner Super Admin", email: "owner@gosme.my" },
      recent_activity: [
        {
          id: "ev-1",
          action: "platform_staff.created",
          created_at: "2026-12-10T09:00:00Z",
        },
      ],
    },
  };
}

function renderStaff() {
  return render(
    <MemoryRouter>
      <ToastProvider>
        <StaffPage />
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe("StaffPage (Fasa I)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = SUPER_ME;
    apiMocks.get.mockImplementation(async (path: string) => {
      if (path === "/staff") return LIST_RESPONSE;
      if (path === "/staff/s-sa") return detailFor(STAFF_ROWS[0]);
      if (path === "/staff/s-sup") return detailFor(STAFF_ROWS[1]);
      if (path === "/staff/s-bil") return detailFor(STAFF_ROWS[2]);
      throw new Error(`Unexpected GET ${path}`);
    });
    apiMocks.post.mockResolvedValue({ data: { ...STAFF_ROWS[1], status: "inactive" } });
    apiMocks.patch.mockResolvedValue({ data: { ...STAFF_ROWS[1], name: "Aina Kemas Kini" } });
    apiMocks.put.mockResolvedValue({ data: { ...STAFF_ROWS[1], has_custom_permissions: true } });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders KPI cards, staff list, and contains zero 'Tenant' UI text", async () => {
    const { container } = renderStaff();
    await waitFor(() => expect(screen.getAllByText("Owner Super Admin").length).toBeGreaterThan(0));
    expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0);
    expect(screen.getByText("Jumlah Admin")).toBeTruthy();
    expect(screen.getByText("Kebenaran Tersuai")).toBeTruthy();
    expect(container.textContent?.toLowerCase()).not.toContain("tenant");
  });

  it("supports search and role/status filters", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    fireEvent.change(screen.getByPlaceholderText("Cari nama atau e-mel admin..."), {
      target: { value: "aina" },
    });
    fireEvent.change(screen.getByLabelText("Tapis mengikut peranan"), {
      target: { value: "SUPPORT" },
    });
    fireEvent.change(screen.getByLabelText("Tapis mengikut status"), {
      target: { value: "active" },
    });

    await waitFor(() => {
      const calls = apiMocks.get.mock.calls;
      const last = calls[calls.length - 1];
      expect(last[0]).toBe("/staff");
      expect(last[1]).toMatchObject({ q: "aina", role: "SUPPORT", status: "active" });
    });
  });

  it("adds a new admin via modal", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole("button", { name: /Tambah Admin/i }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Nama Penuh"), { target: { value: "Farah Ali" } });
    fireEvent.change(within(dialog).getByLabelText("E-mel Admin"), { target: { value: "farah@gosme.my" } });
    fireEvent.change(within(dialog).getByLabelText(/Kata Laluan Awal/i), { target: { value: "StrongPass123!" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Tambah & Aktifkan Admin/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith("/staff", {
        name: "Farah Ali",
        email: "farah@gosme.my",
        password: "StrongPass123!",
        platform_role: "SUPPORT",
      });
    });
  });

  it("edits an admin name via detail tab and modal", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole("tab", { name: /Butiran Admin/i }));
    await waitFor(() => expect(screen.getByLabelText("Pilih Admin:")).toBeTruthy());
    fireEvent.change(screen.getByLabelText("Pilih Admin:"), { target: { value: "s-sup" } });

    await waitFor(() => expect(screen.getByRole("button", { name: /Edit Maklumat/i })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: /Edit Maklumat/i }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Nama Penuh"), { target: { value: "Aina Kemas Kini" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /Simpan Perubahan/i }));

    await waitFor(() => {
      expect(apiMocks.patch).toHaveBeenCalledWith("/staff/s-sup", { name: "Aina Kemas Kini" });
    });
  });

  it("deactivates and reactivates admins with confirm dialog", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    const triggers = screen.getAllByRole("button", { name: "Tindakan untuk Aina Sokongan" });
    fireEvent.click(triggers[0]);
    fireEvent.click(await screen.findByRole("menuitem", { name: /Nyahaktifkan/i }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Nyahaktifkan Admin Ini/i)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: /Ya, Nyahaktifkan/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith("/staff/s-sup/deactivate");
    });

    const hafizTriggers = screen.getAllByRole("button", { name: "Tindakan untuk Hafiz Bil" });
    fireEvent.click(hafizTriggers[0]);
    fireEvent.click(await screen.findByRole("menuitem", { name: /Aktifkan Semula/i }));

    const reactivateDialog = await screen.findByRole("dialog");
    fireEvent.click(within(reactivateDialog).getByRole("button", { name: /Ya, Aktifkan/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith("/staff/s-bil/reactivate");
    });
  });

  it("shows permission matrix, toggles individual permission, confirms and saves", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole("tab", { name: /Kebenaran Admin/i }));
    fireEvent.change(await screen.findByLabelText("Urus Kebenaran Untuk:"), {
      target: { value: "s-sup" },
    });

    await waitFor(() => expect(screen.getByText("Lihat Promosi")).toBeTruthy());
    fireEvent.click(screen.getByLabelText(/Lihat Promosi/i));
    fireEvent.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Sahkan Perubahan Kebenaran/i)).toBeTruthy();
    expect(within(dialog).getByText(/\+ Lihat Promosi/i)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /Ya, Simpan Kebenaran/i }));

    await waitFor(() => {
      expect(apiMocks.put).toHaveBeenCalledWith("/staff/s-sup/permissions", {
        permissions: expect.arrayContaining(["promotions.view"]),
      });
    });
  });

  it("locks protected Super Admin view in permission matrix", async () => {
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Owner Super Admin").length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole("tab", { name: /Kebenaran Admin/i }));
    await waitFor(() =>
      expect(screen.getByText(/Super Admin Terlindung - Akses Penuh Dikunci/i)).toBeTruthy(),
    );
    expect(screen.queryByRole("button", { name: /Simpan Perubahan/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Buang Semua/i })).toBeNull();
  });

  it("hides mutating actions for read-only ADMIN with staff.view only", async () => {
    authState.current = READONLY_ADMIN_ME;
    renderStaff();
    await waitFor(() => expect(screen.getAllByText("Aina Sokongan").length).toBeGreaterThan(0));

    expect(screen.queryByRole("button", { name: /Tambah Admin/i })).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: /Kebenaran Admin/i }));
    fireEvent.change(await screen.findByLabelText("Urus Kebenaran Untuk:"), {
      target: { value: "s-sup" },
    });
    await waitFor(() => expect(screen.getByText(/Mod Baca Sahaja/i)).toBeTruthy());
    expect(screen.queryByRole("button", { name: /Simpan Perubahan/i })).toBeNull();
  });

  it("shows empty state and error state properly", async () => {
    apiMocks.get.mockResolvedValueOnce({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
    });
    renderStaff();
    await waitFor(() => expect(screen.getByText("Tiada admin ditemui")).toBeTruthy());

    cleanup();
    apiMocks.get.mockRejectedValueOnce({ message: "Ralat pelayan sementara", status: 500 });
    renderStaff();
    await waitFor(() => expect(screen.getByText("Ralat pelayan sementara")).toBeTruthy());
  });
});
