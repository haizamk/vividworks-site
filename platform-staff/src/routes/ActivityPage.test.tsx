// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AuditListResponse, MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { ActivityPage } from "./ActivityPage";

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

const FULL_ME: MeResponse = {
  user: { id: "u-sa", name: "Khairul Haizam", email: "owner@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-sa", platform_role: "SUPER_ADMIN", status: "active" },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

const LIMITED_AUDIT_ME: MeResponse = {
  user: { id: "u-lim", name: "Pemeriksa Audit", email: "audit@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-lim", platform_role: "SUPPORT", status: "active" },
  permissions: ["audit.support_filtered"],
};

const BILLING_ME: MeResponse = {
  user: { id: "u-bil", name: "Hafiz Bil", email: "hafiz@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-bil", platform_role: "BILLING_ADMIN", status: "active" },
  permissions: permissionsForRole("BILLING_ADMIN"),
};

const LIST_RES: AuditListResponse = {
  data: [
    {
      id: "ac-1",
      action: "support_ticket.replied",
      actor_user_id: "u-sa",
      actor: { id: "u-sa", name: "Khairul Haizam", email: "owner@gosme.my" },
      target_type: "support_ticket",
      target_id: "tk-101",
      target_label: "GSM-101 - Isu Domain",
      module: "tickets",
      category: "mutation",
      outcome: "success",
      metadata: {},
      created_at: new Date().toISOString(),
    },
    {
      id: "ac-2",
      action: "inquiry.viewed",
      actor_user_id: "u-sup",
      actor: { id: "u-sup", name: "Aina Sokongan", email: "aina@gosme.my" },
      target_type: "inquiry",
      target_id: "inq-99",
      target_label: "Budi Santoso",
      module: "inquiries",
      category: "view",
      outcome: "success",
      metadata: {},
      created_at: "2026-12-20T09:00:00Z",
    },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 20, total: 2 },
};

function renderActivity() {
  return render(
    <MemoryRouter>
      <ActivityPage />
    </MemoryRouter>,
  );
}

describe("ActivityPage (Fasa J)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = FULL_ME;
    apiMocks.get.mockResolvedValue(LIST_RES);
  });

  afterEach(() => {
    cleanup();
  });

  it("renders chronological timeline, narrative sentences, target links, and zero 'Tenant' text", async () => {
    const { container } = renderActivity();
    await waitFor(() => expect(screen.getByText(/Khairul Haizam - Tiket sokongan dibalas/i)).toBeTruthy());
    expect(screen.getAllByText("Hari Ini").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("link", { name: /Buka Tiket/i })).toBeTruthy();
    expect(screen.getByRole("link", { name: /Lihat Pertanyaan/i })).toBeTruthy();
    expect(container.textContent?.toLowerCase()).not.toContain("tenant");
  });

  it("hides target links when admin lacks module view permission and uses support endpoint", async () => {
    authState.current = LIMITED_AUDIT_ME;
    renderActivity();
    await waitFor(() => expect(apiMocks.get).toHaveBeenCalled());
    expect(apiMocks.get.mock.calls[0][0]).toBe("/audit-events/support");
    expect(screen.queryByRole("link", { name: /Buka Tiket/i })).toBeNull();
    expect(screen.queryByRole("link", { name: /Lihat Pertanyaan/i })).toBeNull();
  });

  it("applies quick date presets and category filter", async () => {
    renderActivity();
    await waitFor(() => expect(screen.getByText(/Khairul Haizam - Tiket sokongan dibalas/i)).toBeTruthy());

    fireEvent.click(screen.getByRole("button", { name: "7 Hari Terakhir" }));
    fireEvent.change(screen.getByLabelText("Tapis kategori aktiviti"), {
      target: { value: "view" },
    });

    await waitFor(() => {
      const last = apiMocks.get.mock.calls[apiMocks.get.mock.calls.length - 1];
      expect(last[1]).toMatchObject({ category: "view" });
      expect(last[1].date_from).toBeTruthy();
    });
  });

  it("renders AccessDeniedState, empty state, and error state properly", async () => {
    authState.current = BILLING_ME;
    renderActivity();
    expect(screen.getByText("Akses Rekod Aktiviti Dihadkan")).toBeTruthy();

    cleanup();
    authState.current = FULL_ME;
    apiMocks.get.mockResolvedValueOnce({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 },
    });
    renderActivity();
    await waitFor(() => expect(screen.getByText("Tiada aktiviti ditemui")).toBeTruthy());

    cleanup();
    apiMocks.get.mockRejectedValueOnce({ message: "Ralat memuatkan aktiviti", status: 500 });
    renderActivity();
    await waitFor(() => expect(screen.getByText("Ralat memuatkan aktiviti")).toBeTruthy());
  });
});
