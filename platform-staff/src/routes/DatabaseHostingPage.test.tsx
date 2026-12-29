// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { DatabaseHostingPage } from "./DatabaseHostingPage";

const apiMock = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
}));

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: apiMock,
}));

const sampleServers = [
  {
    id: "01a2c19e-5739-7312-baa6-274592dcb9c4",
    code: "gdh-pg-01",
    name: "GDH Primary Cluster",
    region: "ap-southeast-sgp",
    engine: "postgresql",
    engine_version: "18",
    private_host: "10.88.0.10",
    public_host: "db.gosme.my",
    pg_port: 5432,
    pgbouncer_tx_port: 6432,
    pgbouncer_session_port: 6433,
    max_databases: 250,
    max_storage_bytes: 80 * 1024 * 1024 * 1024,
    active_instances_count: 1,
    status: "active",
    health_checked_at: "2026-12-29T12:00:00Z",
    last_health_error: null,
  },
];

const sampleInstances = [
  {
    id: "01a2c19e-9999-7312-baa6-274592dcb9c4",
    tenant_id: "01a2c19e-1111-7312-baa6-274592dcb9c4",
    display_name: "Kedai Kopi DB",
    db_name: "gdh_db_abc123def456",
    owner_role: "gdh_u_abc123def456",
    engine_version: "18",
    status: "suspended",
    enforcement_state: "suspended",
    last_size_bytes: 15 * 1024 * 1024,
    active_connections: 0,
    created_at: "2026-12-29T10:00:00Z",
    tenant: { id: "01a2c19e-1111-7312-baa6-274592dcb9c4", slug: "kedai-kopi", name: "Kedai Kopi Sdn Bhd" },
    server: { id: "01a2c19e-5739-7312-baa6-274592dcb9c4", code: "gdh-pg-01", name: "GDH Primary Cluster", public_host: "db.gosme.my" },
  },
];

describe("DatabaseHostingPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMock.get.mockImplementation((path: string) => {
      if (path === "/databases/servers") return Promise.resolve({ data: sampleServers });
      if (path === "/databases/instances") return Promise.resolve({ data: sampleInstances });
      if (path === "/databases/backups") return Promise.resolve({ data: [] });
      if (path === "/databases/operations") return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders cluster servers and runs health check", async () => {
    apiMock.post.mockResolvedValueOnce({
      data: { ...sampleServers[0], status: "active" },
    });

    render(
      <ToastProvider>
        <DatabaseHostingPage />
      </ToastProvider>,
    );

    expect(await screen.findByText("gdh-pg-01")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Semak Kesihatan" }));
    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        "/databases/servers/01a2c19e-5739-7312-baa6-274592dcb9c4/health-check",
      );
    });
  });

  it("switches to instances tab and restores suspended database", async () => {
    apiMock.post.mockResolvedValueOnce({
      data: { ...sampleInstances[0], status: "active", enforcement_state: "normal" },
    });

    render(
      <ToastProvider>
        <DatabaseHostingPage />
      </ToastProvider>,
    );

    await screen.findByText("gdh-pg-01");
    fireEvent.click(screen.getByRole("tab", { name: /Database Pelanggan/ }));
    expect(await screen.findByText("gdh_db_abc123def456")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Pulih" }));
    await waitFor(() => {
      expect(apiMock.post).toHaveBeenCalledWith(
        "/databases/instances/01a2c19e-9999-7312-baa6-274592dcb9c4/restore",
      );
    });
  });
});
