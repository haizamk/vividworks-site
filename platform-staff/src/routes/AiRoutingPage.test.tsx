// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { AiRoutingPage } from "./AiRoutingPage";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMock,
}));

const sampleConfigs = [
  {
    id: 1,
    plan_id: 1,
    capability: "image",
    primary_model_id: "google/gemini-3.1-flash-lite-image",
    backup_model_id: "google/gemini-3.1-flash-image",
    primary_timeout_ms: 100000,
    backup_timeout_ms: 100000,
    max_output_tokens: null,
    temperature: null,
    is_enabled: true,
    config_version: 2,
    plan: { id: 1, code: "starter", name: "Starter" },
  },
];

const samplePlans = [
  {
    id: 1,
    code: "starter",
    name: "Starter",
    is_active: true,
    is_public: true,
    max_websites: 1,
    website_quota_mode: "lifetime",
    max_subdomains: 1,
    image_quota_limit: 6,
    image_quota_mode: "lifetime",
    ai_edit_daily_limit: null,
    ai_edit_monthly_limit: 2,
    ai_edit_lifetime_limit: 10,
  },
];

describe("AiRoutingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.get.mockImplementation((path: string) => {
      if (path === "/ai-routing/configs") return Promise.resolve({ data: sampleConfigs });
      if (path === "/ai-routing/plans") return Promise.resolve({ data: samplePlans });
      if (path === "/ai-routing/attempts") return Promise.resolve({ data: [] });
      if (path === "/ai-routing/audit-logs") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders routing configs and toggles kill switch", async () => {
    apiMock.patch.mockResolvedValueOnce({
      data: { ...sampleConfigs[0], is_enabled: false, config_version: 3 },
    });

    render(
      <ToastProvider>
        <AiRoutingPage />
      </ToastProvider>,
    );

    expect(await screen.findByText("google/gemini-3.1-flash-lite-image")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Matikan" }));
    await waitFor(() => {
      expect(apiMock.patch).toHaveBeenCalledWith(
        "/ai-routing/configs/1",
        expect.objectContaining({ is_enabled: false }),
      );
    });
  });

  it("shows OpenRouter validation errors when updating a config fails", async () => {
    apiMock.patch.mockRejectedValueOnce({
      message: "Model tidak sah.",
      status: 422,
      fields: { primary_model_id: ["Model bad/model tidak wujud di OpenRouter."] },
    });

    render(
      <ToastProvider>
        <AiRoutingPage />
      </ToastProvider>,
    );

    expect(await screen.findByText("google/gemini-3.1-flash-lite-image")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sunting" }));
    expect(screen.getByLabelText("Timeout Utama (ms, 5000–300000)").getAttribute("max")).toBe("300000");
    expect(screen.getByLabelText("Timeout Sandaran (ms, 5000–300000)").getAttribute("max")).toBe("300000");
    fireEvent.change(screen.getByLabelText("Model Utama (Primary)"), {
      target: { value: "bad/model" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Simpan perubahan" }));

    expect(await screen.findByText("Model bad/model tidak wujud di OpenRouter.")).toBeTruthy();
  });

  it("switches to plans tab and updates plan quota", async () => {
    apiMock.patch.mockResolvedValueOnce({
      data: { ...samplePlans[0], image_quota_limit: 8 },
    });

    render(
      <ToastProvider>
        <AiRoutingPage />
      </ToastProvider>,
    );

    await screen.findByText("google/gemini-3.1-flash-lite-image");
    fireEvent.click(screen.getByRole("tab", { name: "Had Kuota Pelan" }));
    fireEvent.click(await screen.findByRole("button", { name: "Sunting kuota Starter" }));
    fireEvent.change(screen.getByLabelText("Had imej AI"), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan kuota" }));

    await waitFor(() => {
      expect(apiMock.patch).toHaveBeenCalledWith(
        "/ai-routing/plans/starter",
        expect.objectContaining({ image_quota_limit: 8 }),
      );
    });
  });
});
