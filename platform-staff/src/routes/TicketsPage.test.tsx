// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { TicketDetailPage, TicketsPage } from "./TicketsPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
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

const SUPPORT_ME: MeResponse = {
  user: { id: "u-s", email: "support@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-s", platform_role: "SUPPORT", status: "active" },
  permissions: permissionsForRole("SUPPORT"),
};

const VIEW_ONLY_ME: MeResponse = {
  user: { id: "u-v", email: "view@gosme.my", email_verified: true, account_status: "active" },
  staff: { id: "s-v", platform_role: "SUPPORT", status: "active" },
  permissions: ["tickets.view"],
};

const LIST_RES = {
  data: [
    {
      id: "tk-1",
      ticket_code: "GSM-1042",
      user_id: "u-aina",
      tenant_id: "t-aina",
      customer_name: "Aina Rahman",
      customer_email: "aina@contoh.my",
      tenant_name: "Aina Bakery",
      tenant_slug: "aina-bakery",
      subject: "Domain belum disambungkan",
      status: "open" as const,
      priority: "high" as const,
      messages_count: 2,
      last_replied_at: "2026-12-25T10:00:00Z",
      created_at: "2026-12-24T08:00:00Z",
    },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 20, total: 1 },
  summary: { total: 4, open: 2, pending: 1, resolved: 1, closed: 0 },
};

const DETAIL_RES = {
  data: {
    ...LIST_RES.data[0],
    messages: [
      {
        id: "m-1",
        sender_type: "customer" as const,
        sender_email: "aina@contoh.my",
        body: "Salam, domain saya masih belum aktif.",
        source: "email_inbound",
        created_at: "2026-12-24T08:00:00Z",
      },
      {
        id: "m-2",
        sender_type: "admin" as const,
        sender_email: "support@gosme.my",
        body: "Kami sedang menyemak tetapan DNS anda.",
        source: "web",
        created_at: "2026-12-25T10:00:00Z",
      },
    ],
    recent_activity: [
      {
        id: "act-1",
        action: "support_ticket.replied",
        actor_name: "Sokongan GOSME",
        actor_email: "support@gosme.my",
        previous_status: "open",
        new_status: "pending",
        created_at: "2026-12-25T10:00:00Z",
      },
    ],
  },
};

function renderRoutes(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/tickets" element={<TicketsPage />} />
          <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("TicketsPage & TicketDetailPage (Fasa H)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = SUPPORT_ME;
    apiMocks.get.mockImplementation((path: string) => {
      if (path === "/tickets") return Promise.resolve(LIST_RES);
      if (path === "/tickets/tk-1") return Promise.resolve(DETAIL_RES);
      return Promise.reject(new Error("Unexpected GET " + path));
    });
    apiMocks.post.mockResolvedValue({ data: { id: "m-3" } });
    apiMocks.patch.mockResolvedValue({ data: { id: "tk-1", status: "closed" } });
  });

  afterEach(() => cleanup());

  it("renders KPIs, ticket table, filters, and zero 'Tenant' UI text", async () => {
    renderRoutes("/tickets");

    await waitFor(() => {
      expect(screen.getAllByText("#GSM-1042").length).toBeGreaterThan(0);
    });
    expect(screen.getByText("Jumlah Tiket")).toBeTruthy();
    expect(screen.getAllByText("Aina Bakery").length).toBeGreaterThan(0);
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Status Tiket"), {
      target: { value: "open" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/tickets",
        expect.objectContaining({ status: "open", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Susunan Tiket"), {
      target: { value: "priority" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/tickets",
        expect.objectContaining({ sort: "priority" }),
      );
    });
  });

  it("renders detail conversation, replies, updates status via ConfirmDialog, and shows activity", async () => {
    renderRoutes("/tickets/tk-1");

    await waitFor(() => {
      expect(screen.getByText("Domain belum disambungkan")).toBeTruthy();
    });
    expect(screen.getByText("Salam, domain saya masih belum aktif.")).toBeTruthy();
    expect(screen.getByText("Pasukan GOSME")).toBeTruthy();
    expect(screen.getByText("Balasan admin dihantar")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.change(screen.getByLabelText("Mesej balasan"), {
      target: { value: "DNS telah disahkan aktif." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Hantar Balasan/i }));
    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith("/tickets/tk-1/reply", {
        message: "DNS telah disahkan aktif.",
        status: "pending",
      });
    });

    fireEvent.click(screen.getByRole("button", { name: /Tutup Tiket/i }));
    const dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: /Sahkan: Ditutup/i }));
    await waitFor(() => {
      expect(apiMocks.patch).toHaveBeenCalledWith("/tickets/tk-1/status", { status: "closed" });
    });
  });

  it("hides reply form and status buttons for view-only staff", async () => {
    authState.current = VIEW_ONLY_ME;
    renderRoutes("/tickets/tk-1");

    await waitFor(() => {
      expect(screen.getByText("Domain belum disambungkan")).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: /Hantar Balasan/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Tutup Tiket/i })).toBeNull();
  });

  it("shows empty and error states gracefully", async () => {
    apiMocks.get.mockResolvedValueOnce({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 },
      summary: { total: 0, open: 0, pending: 0, resolved: 0, closed: 0 },
    });
    renderRoutes("/tickets");
    await waitFor(() => {
      expect(screen.getByText("Belum ada tiket sokongan")).toBeTruthy();
    });

    cleanup();
    apiMocks.get.mockRejectedValueOnce({ message: "Pelayan terganggu", status: 500 });
    renderRoutes("/tickets");
    await waitFor(() => {
      expect(screen.getByText("Pelayan terganggu")).toBeTruthy();
    });
  });
});
