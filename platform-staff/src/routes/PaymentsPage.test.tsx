// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentsPage } from "./PaymentsPage";

const apiMocks = vi.hoisted(() => ({
  paginated: vi.fn(),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMocks,
}));

const SAMPLE_PAYMENTS = {
  data: [
    {
      id: "cs-1",
      gateway: "paypal_live",
      tenant_id: "t-nizam",
      tenant_name: "Nizam Digital Solution",
      tenant_slug: "nizam-digital",
      plan_code: "grow",
      event_type: null,
      amount: null,
      currency: null,
      status: "pending",
      external_reference: "I-SUB-LIVE-001",
      source: "checkout_session",
      created_at: "2026-12-20T10:00:00Z",
      updated_at: "2026-12-20T10:05:00Z",
    },
    {
      id: "wh-1",
      gateway: "paypal_sandbox",
      tenant_id: null,
      tenant_name: null,
      tenant_slug: null,
      plan_code: null,
      event_type: "BILLING.SUBSCRIPTION.ACTIVATED",
      amount: null,
      currency: null,
      status: "processed",
      external_reference: "WH-EVT-999",
      source: "webhook_event",
      created_at: "2026-12-21T12:00:00Z",
      updated_at: "2026-12-21T12:00:00Z",
    },
  ],
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 25,
    total: 2,
  },
};

function renderPage() {
  return render(
    <MemoryRouter>
      <PaymentsPage />
    </MemoryRouter>,
  );
}

describe("PaymentsPage (Fasa G)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.paginated.mockResolvedValue(SAMPLE_PAYMENTS);
  });

  afterEach(() => cleanup());

  it("renders payment rows with Akaun Perniagaan link, filters, and zero 'Tenant' text", async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    });

    const link = screen.getAllByRole("link", { name: "Nizam Digital Solution" })[0];
    expect(link.getAttribute("href")).toBe("/tenants/t-nizam");
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Saluran"), {
      target: { value: "paypal_live" },
    });
    await waitFor(() => {
      expect(apiMocks.paginated).toHaveBeenCalledWith(
        "/payment-transactions",
        expect.objectContaining({ gateway: "paypal_live", page: 1 }),
      );
    });

    fireEvent.change(screen.getByLabelText("Penapis Sumber"), {
      target: { value: "checkout_session" },
    });
    await waitFor(() => {
      expect(apiMocks.paginated).toHaveBeenCalledWith(
        "/payment-transactions",
        expect.objectContaining({ source: "checkout_session", page: 1 }),
      );
    });
  });

  it("opens read-only detail dialog with zero invented refund or retry actions", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Solution").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Lihat butiran I-SUB-LIVE-001/i }));
    const dialog = screen.getByRole("dialog");

    expect(within(dialog).getByText("Butiran Rekod Pembayaran")).toBeTruthy();
    expect(within(dialog).getByText("I-SUB-LIVE-001")).toBeTruthy();
    expect(within(dialog).getByText(/baca sahaja/i)).toBeTruthy();
    expect(within(dialog).queryByRole("button", { name: /refund|bayar balik|retry|cuba semula/i })).toBeNull();
  });
});
