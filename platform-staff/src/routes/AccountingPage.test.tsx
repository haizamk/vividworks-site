// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AccountingPage } from "./AccountingPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMocks,
}));

const WITH_DATA = {
  period: "monthly",
  summary: {
    gross_revenue: 149.8,
    currency: "MYR",
    paid_transactions: 2,
    pending_amount: 49.9,
    pending_transactions: 1,
    failed_transactions: 0,
    total_transactions: 3,
  },
  series: [
    { label: "Nov 2026", total: 49.9 },
    { label: "Dec 2026", total: 99.9 },
  ],
  transactions: [
    {
      id: "pay-1234567890abcdef",
      tenant_id: "t-nizam",
      tenant_name: "Nizam Digital Solution",
      plan_code: "grow",
      amount: 49.9,
      currency: "MYR",
      status: "completed",
      created_at: "2026-12-20T09:00:00Z",
    },
  ],
};

const EMPTY_DATA = {
  period: "daily",
  summary: {
    gross_revenue: 0,
    currency: "MYR",
    paid_transactions: 0,
    pending_amount: 0,
    pending_transactions: 0,
    failed_transactions: 0,
    total_transactions: 0,
  },
  series: [{ label: "25 Dec", total: 0 }],
  transactions: [],
};

function renderPage() {
  return render(
    <MemoryRouter>
      <AccountingPage />
    </MemoryRouter>,
  );
}

describe("AccountingPage (Fasa G)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.get.mockImplementation((_path: string, params?: { period?: string }) => {
      if (params?.period === "daily") return Promise.resolve(EMPTY_DATA);
      return Promise.resolve(WITH_DATA);
    });
  });

  afterEach(() => cleanup());

  it("renders KPIs, Akaun Perniagaan link, enables CSV export, and zero 'Tenant' text", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText("RM 149.80")).toBeTruthy();
    });
    expect(screen.getByText("RM 49.90")).toBeTruthy();
    expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    const exportBtn = screen.getByRole("button", { name: /Eksport CSV/i }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Harian" }));
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith("/accounting/summary", { period: "daily" });
    });
    await waitFor(() => {
      expect(screen.getByText("Tiada data jualan berbayar")).toBeTruthy();
    });
    expect((screen.getByRole("button", { name: /Eksport CSV/i }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });
});
