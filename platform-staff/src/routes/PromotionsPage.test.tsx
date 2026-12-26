// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { PromotionsPage } from "./PromotionsPage";

const apiMocks = vi.hoisted(() => ({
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

const BILLING_ME: MeResponse = {
  user: { id: "u-b", email: "billing@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-b", platform_role: "BILLING_ADMIN", status: "active" },
  permissions: permissionsForRole("BILLING_ADMIN"),
};

const READONLY_ME: MeResponse = {
  user: { id: "u-r", email: "viewer@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-r", platform_role: "SUPPORT", status: "active" },
  permissions: ["promotions.view"],
};

const PROMOS_RESPONSE = {
  data: [
    {
      id: "promo-1",
      code: "GOSME25",
      label: "Diskaun Pelancaran 25%",
      description: "Sah untuk pelan Grow",
      discount_type: "percent" as const,
      discount_value: 25,
      currency: "MYR",
      plan_code: "grow" as const,
      max_redemptions: 100,
      redemptions_count: 14,
      starts_at: "2026-12-01T00:00:00Z",
      ends_at: "2027-01-31T00:00:00Z",
      is_active: true,
      show_on_frontpage: true,
    },
  ],
  meta: {
    total: 1,
    filtered_total: 1,
    active_count: 1,
    total_redemptions: 14,
  },
};

function renderPage() {
  return render(
    <ToastProvider>
      <PromotionsPage />
    </ToastProvider>,
  );
}

describe("PromotionsPage (Fasa G)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = BILLING_ME;
    apiMocks.get.mockResolvedValue(PROMOS_RESPONSE);
    apiMocks.post.mockResolvedValue({
      data: { ...PROMOS_RESPONSE.data[0], id: "promo-2", code: "RAYA2027" },
    });
    apiMocks.patch.mockResolvedValue({
      data: { ...PROMOS_RESPONSE.data[0], label: "Label Baharu" },
    });
    apiMocks.delete.mockResolvedValue({ deleted: true });
  });

  afterEach(() => cleanup());

  it("renders KPI cards, table, filters, and zero 'Tenant' UI text", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText("GOSME25").length).toBeGreaterThan(0);
    });
    expect(screen.getByText("Jumlah Kod Promosi")).toBeTruthy();
    expect(screen.getByText("Kod Aktif")).toBeTruthy();
    expect(screen.getByText("Jumlah Penebusan")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Status Promosi"), {
      target: { value: "active" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/promotions",
        expect.objectContaining({ status: "active" }),
      );
    });
  });

  it("validates percent > 100 and creates a new promotion", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText("GOSME25").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Tambah Promosi/i }));
    const dialog = screen.getByRole("dialog");

    fireEvent.change(within(dialog).getByLabelText(/^Kod Promosi/i), {
      target: { value: "raya2027" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Label Kempen/i), {
      target: { value: "Kempen Raya 2027" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Nilai Diskaun/i), {
      target: { value: "120" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Kod Promosi/i }));

    expect(within(dialog).getByText(/tidak boleh melebihi 100%/i)).toBeTruthy();
    expect(apiMocks.post).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/Nilai Diskaun/i), {
      target: { value: "30" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Kod Promosi/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith(
        "/promotions",
        expect.objectContaining({
          code: "RAYA2027",
          label: "Kempen Raya 2027",
          discount_type: "percent",
          discount_value: 30,
        }),
      );
    });
  });

  it("edits and deletes a promotion via ConfirmDialog", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText("GOSME25").length).toBeGreaterThan(0);
    });

    const menuButtons = screen.getAllByRole("button", { name: /Tindakan untuk GOSME25/i });
    fireEvent.click(menuButtons[0]);
    fireEvent.click(screen.getByRole("menuitem", { name: /Edit Promosi/i }));

    const editDialog = screen.getByRole("dialog");
    fireEvent.change(within(editDialog).getByLabelText(/Label Kempen/i), {
      target: { value: "Label Baharu" },
    });
    fireEvent.click(within(editDialog).getByRole("button", { name: /Simpan Perubahan/i }));

    await waitFor(() => {
      expect(apiMocks.patch).toHaveBeenCalledWith(
        "/promotions/promo-1",
        expect.objectContaining({ label: "Label Baharu" }),
      );
    });

    fireEvent.click(screen.getAllByRole("button", { name: /Tindakan untuk GOSME25/i })[0]);
    fireEvent.click(screen.getByRole("menuitem", { name: /Padam Promosi/i }));
    const deleteDialog = screen.getByRole("dialog");
    fireEvent.click(within(deleteDialog).getByRole("button", { name: /Padam Promosi/i }));

    await waitFor(() => {
      expect(apiMocks.delete).toHaveBeenCalledWith("/promotions/promo-1");
    });
  });

  it("hides mutation actions for view-only staff", async () => {
    authState.current = READONLY_ME;
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText("GOSME25").length).toBeGreaterThan(0);
    });

    expect(screen.queryByRole("button", { name: /Tambah Promosi/i })).toBeNull();
    fireEvent.click(screen.getAllByRole("button", { name: /Tindakan untuk GOSME25/i })[0]);
    expect(screen.getByRole("menuitem", { name: /Lihat Butiran/i })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /Edit Promosi/i })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Padam Promosi/i })).toBeNull();
  });
});
