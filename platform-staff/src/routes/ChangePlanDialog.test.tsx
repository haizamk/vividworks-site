// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";

const apiMocks = vi.hoisted(() => ({
  post: vi.fn().mockResolvedValue({
    data: {
      id: "sub-new",
      tenant_id: "t-1",
      plan_code: "pro",
      previous_plan_code: "free",
      direction: "upgrade",
      status: "active",
      payment_provider: "manual_admin",
      starts_at: "2026-12-30T13:00:00Z",
      ends_at: null,
    },
  }),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMocks,
}));

import { ChangePlanDialog } from "./ChangePlanDialog";

describe("ChangePlanDialog", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows Naik Taraf when upgrading and submits change_plan with reason", async () => {
    const onSuccess = vi.fn();
    render(
      <ToastProvider>
        <ChangePlanDialog
          open
          tenantId="t-1"
          businessName="Kedai Kopi Ali"
          businessSlug="kedai-kopi-ali"
          customerEmail="ali@contoh.my"
          currentPlanCode="free"
          currentProvider="paypal_live"
          onClose={() => {}}
          onSuccess={onSuccess}
        />
      </ToastProvider>,
    );

    expect(screen.getByText(/Naik Taraf \(Upgrade\)/i)).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenants?\b/i);

    fireEvent.click(screen.getByRole("radio", { name: /Pro \(GOSME Suite\)/i }));
    fireEvent.change(screen.getByLabelText(/Sebab Perubahan/i), {
      target: { value: "Bayaran manual pindahan bank disahkan" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sahkan Naik Taraf ke Pro/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith(
        "/tenants/t-1/subscriptions/adjust",
        {
          operation: "change_plan",
          plan_code: "pro",
          reason: "Bayaran manual pindahan bank disahkan",
        },
      );
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("shows Turun Taraf and warning copy when downgrading", async () => {
    render(
      <ToastProvider>
        <ChangePlanDialog
          open
          tenantId="t-2"
          businessName="Bengkel Maju"
          currentPlanCode="pro"
          onClose={() => {}}
          onSuccess={() => {}}
        />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("radio", { name: /Starter \(Percuma\)/i }));
    expect(screen.getByText(/Turun Taraf \(Downgrade\)/i)).toBeTruthy();
    expect(screen.getByText(/tidak memadam laman web atau pangkalan data sedia ada/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Sahkan Turun Taraf ke Starter/i })).toBeTruthy();
  });
});
