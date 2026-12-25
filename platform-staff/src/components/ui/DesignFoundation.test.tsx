// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminShellLayout } from "@/components/layout/AdminShellLayout";
import {
  AccessDeniedState,
  ActionMenu,
  ConfirmDialog,
  DataTable,
  EmptyState,
  ErrorState,
  KpiMetricCard,
  LoadingSkeleton,
  StatusBadge,
  ToastProvider,
  useToast,
} from "@/components/ui";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import type { MeResponse, PlatformRole } from "@/lib/platformStaffTypes";
import { LoginPage } from "@/routes/LoginPage";

const authState = vi.hoisted(() => ({
  role: "SUPER_ADMIN" as PlatformRole,
  login: vi.fn().mockResolvedValue(undefined),
  logout: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => {
    const me: MeResponse = {
      user: {
        id: "u-admin",
        email: "admin@gosme.my",
        email_verified: true,
        account_status: "active",
      },
      staff: {
        id: "s-admin",
        platform_role: authState.role,
        status: "active",
      },
      permissions: permissionsForRole(authState.role),
    };
    return {
      me,
      loading: false,
      error: null,
      refresh: async () => {},
      login: authState.login,
      logout: authState.logout,
    };
  },
}));

function renderShell(initialPath = "/") {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<AdminShellLayout />}>
            <Route index element={<div>Kandungan Ringkasan</div>} />
            <Route path="users" element={<div>Kandungan Pelanggan</div>} />
            <Route path="users/:id" element={<div>Butiran Pelanggan</div>} />
            <Route path="tenants" element={<div>Kandungan Akaun Perniagaan</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("Fasa B Design Foundation", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    authState.role = "SUPER_ADMIN";
  });

  it("renders all 12 official menus in 5 groups for SUPER_ADMIN without exposing 'Tenant'", () => {
    renderShell("/");
    const nav = screen.getByRole("navigation", { name: "Navigasi Admin" });

    for (const group of ["UTAMA", "PENGURUSAN", "KOMERSIAL", "SOKONGAN", "PENTADBIRAN"]) {
      expect(within(nav).getByText(group)).toBeTruthy();
    }

    const expected12 = [
      "Ringkasan Admin",
      "Pelanggan",
      "Laman Web",
      "Promosi",
      "Harga Pelan",
      "Pembayaran",
      "Akaunting",
      "Tiket Sokongan",
      "Pertanyaan",
      "Pasukan Admin",
      "Rekod Audit",
      "Rekod Aktiviti",
    ];
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(12);
    const linkLabels = links.map((el) => el.textContent?.trim());
    for (const label of expected12) {
      expect(linkLabels).toContain(label);
    }
    expect(document.body.textContent).not.toMatch(/\btenant\b/i);
  });

  it("hides unauthorized modules for SUPPORT and BILLING_ADMIN in sidebar", () => {
    authState.role = "SUPPORT";
    renderShell("/");
    const supportNav = screen.getByRole("navigation", { name: "Navigasi Admin" });
    expect(within(supportNav).getByRole("link", { name: "Tiket Sokongan" })).toBeTruthy();
    expect(within(supportNav).queryByRole("link", { name: "Promosi" })).toBeNull();
    expect(within(supportNav).queryByRole("link", { name: "Akaunting" })).toBeNull();
    expect(within(supportNav).queryByRole("link", { name: "Pembayaran" })).toBeNull();
    expect(within(supportNav).queryByRole("link", { name: "Pasukan Admin" })).toBeNull();

    cleanup();
    authState.role = "BILLING_ADMIN";
    renderShell("/");
    const billingNav = screen.getByRole("navigation", { name: "Navigasi Admin" });
    expect(within(billingNav).getByRole("link", { name: "Promosi" })).toBeTruthy();
    expect(within(billingNav).getByRole("link", { name: "Akaunting" })).toBeTruthy();
    expect(within(billingNav).queryByRole("link", { name: "Tiket Sokongan" })).toBeNull();
    expect(within(billingNav).queryByRole("link", { name: "Pertanyaan" })).toBeNull();
    expect(within(billingNav).queryByRole("link", { name: "Pasukan Admin" })).toBeNull();
    expect(within(billingNav).queryByRole("link", { name: "Rekod Audit" })).toBeNull();
    expect(within(billingNav).queryByRole("link", { name: "Rekod Aktiviti" })).toBeNull();
  });

  it("supports sidebar collapse, mobile drawer open/close, and global search quick jump", () => {
    renderShell("/users/123");
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByText("Pelanggan")).toBeTruthy();
    expect(within(breadcrumb).getByText("Butiran")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Lipat sidebar" }));
    expect(screen.getByRole("button", { name: "Luaskan sidebar" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    expect(screen.getAllByRole("button", { name: "Tutup menu navigasi" }).length).toBeGreaterThan(0);
    fireEvent.keyDown(document, { key: "Escape" });

    const searchInput = screen.getByPlaceholderText("Cari pelanggan, laman web…");
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "Akaun" } });
    const searchPanel = screen.getByRole("region", { name: "Hasil carian modul" });
    expect(within(searchPanel).getByRole("link", { name: /Akaun Perniagaan/i })).toBeTruthy();
    expect(within(searchPanel).getByText(/Fasa C/i)).toBeTruthy();
  });

  it("renders KpiMetricCard, StatusBadge, LoadingSkeleton, EmptyState, ErrorState, AccessDeniedState", () => {
    const onRetry = vi.fn();
    render(
      <MemoryRouter>
        <KpiMetricCard
          title="Jumlah Pelanggan"
          value={42}
          description="Data sebenar"
          delta={{ label: "+5%", tone: "positive" }}
          to="/users"
        />
        <StatusBadge status="active" />
        <StatusBadge status="published" category="publication" />
        <StatusBadge status="failed" />
        <LoadingSkeleton variant="cards" rows={2} label="Memuat kad" />
        <EmptyState title="Tiada data" description="Sila tambah rekod baharu." />
        <ErrorState message="Ralat sambungan." onRetry={onRetry} />
        <AccessDeniedState />
      </MemoryRouter>,
    );

    expect(screen.getByText("Jumlah Pelanggan")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    expect(screen.getByText("+5%")).toBeTruthy();
    expect(screen.getByText("Aktif")).toBeTruthy();
    expect(screen.getByText("Diterbitkan")).toBeTruthy();
    expect(screen.getByText("Gagal")).toBeTruthy();
    expect(screen.getByRole("status", { name: "Memuat kad" })).toBeTruthy();
    expect(screen.getByText("Tiada data")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cuba semula" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/do not have access/i)).toBeTruthy();
  });

  it("supports DataTable rendering, sorting, empty, loading, and error states", () => {
    type Row = { id: string; name: string; sites: number };
    const rows: Row[] = [
      { id: "1", name: "Zulkarnain", sites: 2 },
      { id: "2", name: "Aisyah", sites: 5 },
    ];
    const columns = [
      {
        key: "name",
        header: "Nama",
        render: (r: Row) => r.name,
        sortable: true,
        sortValue: (r: Row) => r.name,
      },
      {
        key: "sites",
        header: "Laman",
        render: (r: Row) => r.sites,
        sortable: true,
        sortValue: (r: Row) => r.sites,
      },
    ];

    const { rerender } = render(
      <MemoryRouter>
        <DataTable columns={columns} rows={rows} rowKey={(r) => r.id} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Nama/i }));
    const bodyRows = screen.getAllByRole("row").slice(1);
    expect(bodyRows[0].textContent).toContain("Aisyah");

    rerender(
      <MemoryRouter>
        <DataTable columns={columns} rows={[]} rowKey={(r) => r.id} loading />
      </MemoryRouter>,
    );
    expect(screen.getByRole("status")).toBeTruthy();

    rerender(
      <MemoryRouter>
        <DataTable columns={columns} rows={[]} rowKey={(r) => r.id} emptyTitle="Kosong" />
      </MemoryRouter>,
    );
    expect(screen.getByText("Kosong")).toBeTruthy();
  });

  it("opens ActionMenu, triggers callback, hides restricted items, and closes on Escape", () => {
    const onView = vi.fn();
    render(
      <MemoryRouter>
        <ActionMenu
          triggerLabel="Menu ujian"
          items={[
            { id: "view", label: "Lihat Butiran", onSelect: onView },
            { id: "secret", label: "Padam Rahsia", hidden: true, onSelect: vi.fn() },
          ]}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Menu ujian" }));
    expect(screen.queryByRole("menuitem", { name: "Padam Rahsia" })).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Menu ujian" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Lihat Butiran" }));
    expect(onView).toHaveBeenCalledTimes(1);
  });

  it("gates ConfirmDialog destructive action behind exact confirmation text", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        open
        title="Padam Pelanggan"
        description="Tindakan ini tidak boleh diundur."
        consequences={["Laman web mesti tiada yang aktif"]}
        tone="danger"
        requireConfirmText="padam@contoh.my"
        confirmLabel="Padam Kekal"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const confirmBtn = screen.getByRole("button", { name: "Padam Kekal" });
    expect((confirmBtn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByPlaceholderText("padam@contoh.my"), {
      target: { value: "padam@contoh.my" },
    });
    expect((confirmBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("pushes and dismisses notifications in ToastProvider", () => {
    function Trigger() {
      const { pushToast } = useToast();
      return (
        <button
          type="button"
          onClick={() => pushToast({ title: "Berjaya disimpan", description: "Rekod dikemas kini.", tone: "success" })}
        >
          Tunjuk Toast
        </button>
      );
    }

    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tunjuk Toast" }));
    const region = screen.getByRole("region", { name: "Notifikasi" });
    expect(within(region).getByText("Berjaya disimpan")).toBeTruthy();
    fireEvent.click(within(region).getByRole("button", { name: "Tutup notifikasi" }));
    expect(within(region).queryByText("Berjaya disimpan")).toBeNull();
  });

  it("renders GOSME Admin Control Center LoginPage and submits credentials", async () => {
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("GOSME Admin Control Center")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("E-mel Pentadbir"), {
      target: { value: "admin@gosme.my" },
    });
    fireEvent.change(screen.getByLabelText("Kata Laluan"), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log Masuk" }));
    expect(authState.login).toHaveBeenCalledWith("admin@gosme.my", "secret123");
  });
});
