// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuditListResponse, MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { AuditPage } from "./AuditPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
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
  user: { id: "u-sa", name: "Khairul Haizam", email: "owner@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-sa", platform_role: "SUPER_ADMIN", status: "active" },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

const SUPPORT_ME: MeResponse = {
  user: { id: "u-sup", name: "Aina Sokongan", email: "aina@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-sup", platform_role: "SUPPORT", status: "active" },
  permissions: permissionsForRole("SUPPORT"),
};

const BILLING_ME: MeResponse = {
  user: { id: "u-bil", name: "Hafiz Bil", email: "hafiz@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-bil", platform_role: "BILLING_ADMIN", status: "active" },
  permissions: permissionsForRole("BILLING_ADMIN"),
};

const LIST_RES: AuditListResponse = {
  data: [
    {
      id: "ev-1",
      action: "platform_staff.permissions_updated",
      actor_user_id: "u-sa",
      actor: { id: "u-sa", name: "Khairul Haizam", email: "owner@gosme.my" },
      target_type: "platform_staff",
      target_id: "s-sup",
      target_label: "Aina Sokongan",
      module: "staff",
      category: "mutation",
      outcome: "success",
      metadata: { granted: ["promotions.view"], effective_count: 10 },
      created_at: "2026-12-25T10:00:00Z",
    },
    {
      id: "ev-2",
      action: "platform_staff.protected_super_admin_blocked",
      actor_user_id: "u-adm",
      actor: { id: "u-adm", name: "Admin Biasa", email: "adm@gosme.my" },
      target_type: "platform_staff",
      target_id: "s-sa",
      target_label: "Khairul Haizam",
      module: "security",
      category: "security",
      outcome: "blocked",
      metadata: { operation: "platform_staff.delete_super_admin" },
      created_at: "2026-12-25T09:00:00Z",
    },
  ],
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 2,
    summary: { total: 2, today: 2, blocked: 1, modules_count: 2 },
    actors: [{ id: "u-sa", name: "Khairul Haizam", email: "owner@gosme.my" }],
  },
};

function renderAudit() {
  return render(
    <MemoryRouter>
      <AuditPage />
    </MemoryRouter>,
  );
}

describe("AuditPage (Fasa J)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = SUPER_ME;
    apiMocks.get.mockImplementation(async (path: string) => {
      if (path === "/audit-events" || path === "/audit-events/support") return LIST_RES;
      if (path === "/audit-events/ev-1") {
        return {
          data: {
            ...LIST_RES.data[0],
            request_id: "req-audit-1",
            ip_address: "127.0.0.1",
          },
        };
      }
      throw new Error(`Unexpected GET ${path}`);
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders KPI cards, Bahasa Melayu rows, and zero 'Tenant' UI text", async () => {
    const { container } = renderAudit();
    await waitFor(() => expect(screen.getAllByText("Kebenaran individu dikemas kini").length).toBeGreaterThan(0));
    expect(screen.getByText("Jumlah Rekod")).toBeTruthy();
    expect(screen.getByText("Tindakan Disekat")).toBeTruthy();
    expect(screen.getAllByText("Disekat").length).toBeGreaterThan(0);
    expect(container.textContent?.toLowerCase()).not.toContain("tenant");
  });

  it("SUPPORT loads /audit-events/support only with scope notice", async () => {
    authState.current = SUPPORT_ME;
    renderAudit();
    await waitFor(() => expect(apiMocks.get).toHaveBeenCalled());
    expect(apiMocks.get.mock.calls[0][0]).toBe("/audit-events/support");
    expect(screen.getByText(/ditapis secara automatik di backend mengikut skop sokongan/i)).toBeTruthy();
  });

  it("supports search and module/category/sort filters", async () => {
    renderAudit();
    await waitFor(() => expect(screen.getAllByText("Kebenaran individu dikemas kini").length).toBeGreaterThan(0));

    fireEvent.change(screen.getByPlaceholderText("Cari nama, e-mel, tindakan atau sasaran..."), {
      target: { value: "khairul" },
    });
    fireEvent.change(screen.getByLabelText("Tapis mengikut modul"), {
      target: { value: "staff" },
    });
    fireEvent.change(screen.getByLabelText("Tapis mengikut kategori"), {
      target: { value: "mutation" },
    });
    fireEvent.change(screen.getByLabelText("Susun rekod audit"), {
      target: { value: "created_asc" },
    });

    await waitFor(() => {
      const lastCall = apiMocks.get.mock.calls[apiMocks.get.mock.calls.length - 1];
      expect(lastCall[0]).toBe("/audit-events");
      expect(lastCall[1]).toMatchObject({
        q: "khairul",
        module: "staff",
        category: "mutation",
        sort: "created_asc",
      });
    });
  });

  it("opens detail modal with human-readable metadata and expandable technical section", async () => {
    renderAudit();
    await waitFor(() => expect(screen.getAllByRole("button", { name: /Lihat Butiran/i }).length).toBeGreaterThan(0));

    fireEvent.click(screen.getAllByRole("button", { name: /Lihat Butiran/i })[0]);
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByText("Kebenaran individu dikemas kini")).toBeTruthy();
    expect(within(dialog).getByText(/promotions\.view/)).toBeTruthy();
    expect(within(dialog).getByText(/append-only/i)).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /Butiran Teknikal Tambahan/i }));
    await waitFor(() => expect(within(dialog).getByText(/req-audit-1/)).toBeTruthy());
  });

  it("renders AccessDeniedState when admin has no audit permission", () => {
    authState.current = BILLING_ME;
    renderAudit();
    expect(screen.getByText("Akses Rekod Audit Dihadkan")).toBeTruthy();
  });

  it("renders empty and error states properly", async () => {
    apiMocks.get.mockResolvedValueOnce({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 0 },
    });
    renderAudit();
    await waitFor(() => expect(screen.getByText("Tiada rekod audit ditemui")).toBeTruthy());

    cleanup();
    apiMocks.get.mockRejectedValueOnce({ message: "Ralat sambungan audit", status: 500 });
    renderAudit();
    await waitFor(() => expect(screen.getByText("Ralat sambungan audit")).toBeTruthy());
  });
});
