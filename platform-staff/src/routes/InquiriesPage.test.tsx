// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse, PlatformRole } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { canSeeNavItem, NAV_ITEMS } from "@/lib/platformStaffPermissions";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  downloadBlob: vi.fn(),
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

import { InquiriesPage, InquiryDetailPage } from "./InquiriesPage";

const LIST_RES = {
  data: [
    {
      id: "inq-1",
      name: "Nabilah Aziz",
      email: "nabilah@contoh.my",
      business: "Nabilah Katering",
      plan: "grow",
      message: "Boleh terangkan ciri pelan Grow?",
      created_at: "2026-12-24T09:00:00Z",
    },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
  summary: { total: 5, last_7_days: 3, with_plan: 4, plans: ["grow", "pro"] },
};

const DETAIL_RES = {
  data: LIST_RES.data[0],
  recent_activity: [
    {
      id: "ev-1",
      action: "inquiry.viewed",
      actor_name: "Admin Sistem",
      actor_email: "admin@gosme.my",
      created_at: "2026-12-25T10:00:00Z",
    },
  ],
};

function renderRoutes(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/inquiries" element={<InquiriesPage />} />
          <Route path="/inquiries/:inquiryId" element={<InquiryDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("InquiriesPage & InquiryDetailPage (Fasa H)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.get.mockImplementation((path: string) => {
      if (path === "/inquiries") return Promise.resolve(LIST_RES);
      if (path === "/inquiries/inq-1") return Promise.resolve(DETAIL_RES);
      return Promise.reject(new Error("Unexpected GET " + path));
    });
    apiMocks.downloadBlob.mockResolvedValue(new Blob(["id,name\n"], { type: "text/csv" }));
  });

  afterEach(() => cleanup());

  it("shows Eksport CSV for ADMIN role and hides for SUPPORT", async () => {
    setRole("ADMIN");
    renderRoutes("/inquiries");
    await waitFor(() => {
      expect(screen.getAllByText("Nabilah Aziz").length).toBeGreaterThan(0);
    });
    expect(screen.getByRole("button", { name: /Eksport CSV/i })).toBeTruthy();

    cleanup();
    setRole("SUPPORT");
    renderRoutes("/inquiries");
    await waitFor(() => {
      expect(screen.getAllByText("Nabilah Aziz").length).toBeGreaterThan(0);
    });
    expect(screen.queryByRole("button", { name: /Eksport CSV/i })).toBeNull();
  });

  it("renders KPIs, filters, sort, zero 'Tenant' text, and read-only detail page", async () => {
    setRole("ADMIN");
    renderRoutes("/inquiries");
    await waitFor(() => {
      expect(screen.getByText("Jumlah Pertanyaan")).toBeTruthy();
    });
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Pelan"), {
      target: { value: "grow" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/inquiries",
        expect.objectContaining({ plan: "grow", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Susunan Pertanyaan"), {
      target: { value: "oldest" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/inquiries",
        expect.objectContaining({ sort: "oldest" }),
      );
    });

    cleanup();
    renderRoutes("/inquiries/inq-1");
    await waitFor(() => {
      expect(screen.getByText("Boleh terangkan ciri pelan Grow?")).toBeTruthy();
    });
    expect(screen.getByText("Pertanyaan dilihat")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /balas|arkib|tandakan dibaca/i })).toBeNull();
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);
  });

  it("handles empty and error states gracefully", async () => {
    setRole("ADMIN");
    apiMocks.get.mockResolvedValueOnce({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 25, total: 0 },
      summary: { total: 0, last_7_days: 0, with_plan: 0, plans: [] },
    });
    renderRoutes("/inquiries");
    await waitFor(() => {
      expect(screen.getByText("Belum ada pertanyaan")).toBeTruthy();
    });

    cleanup();
    apiMocks.get.mockRejectedValueOnce({ message: "Ralat rangkaian", status: 500 });
    renderRoutes("/inquiries");
    await waitFor(() => {
      expect(screen.getByText("Ralat rangkaian")).toBeTruthy();
    });
  });
});

describe("inquiries nav", () => {
  it("BILLING_ADMIN cannot see inquiries nav", () => {
    const me: MeResponse = {
      user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: "BILLING_ADMIN", status: "active" },
      permissions: permissionsForRole("BILLING_ADMIN"),
    };
    const item = NAV_ITEMS.find((n) => n.to === "/inquiries")!;
    expect(canSeeNavItem(me, item)).toBe(false);
  });
});
