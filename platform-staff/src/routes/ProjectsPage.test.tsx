// pragma: allowlist secret
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import type { MeResponse } from "@/lib/platformStaffTypes";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";
import { ProjectDetailPage, ProjectsPage } from "./ProjectsPage";

const apiMocks = vi.hoisted(() => ({
  get: vi.fn(),
  paginated: vi.fn(),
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

const SUPER_ADMIN_ME: MeResponse = {
  user: {
    id: "u-super",
    email: "super@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-super",
    platform_role: "SUPER_ADMIN",
    status: "active",
    is_protected_super_admin: true,
  },
  permissions: permissionsForRole("SUPER_ADMIN"),
};

const ADMIN_ME: MeResponse = {
  user: {
    id: "u-admin",
    email: "admin@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-admin",
    platform_role: "ADMIN",
    status: "active",
  },
  permissions: permissionsForRole("ADMIN"),
};

const SUPPORT_ME: MeResponse = {
  user: {
    id: "u-support",
    email: "support@gosme.my",
    email_verified: true,
    account_status: "active",
  },
  staff: {
    id: "s-support",
    platform_role: "SUPPORT",
    status: "active",
  },
  permissions: permissionsForRole("SUPPORT"),
};

const TEMPLATES = [
  { id: "minimal-clean", name: "Minimal Clean", category: "Servis Profesional" },
  { id: "food-restaurant", name: "Food & Restaurant", category: "Makanan & F&B" },
];

const SAMPLE_LIST = {
  data: [
    {
      project_id: "proj_live",
      public_id: "pub_1",
      tenant_id: "t-nizam",
      display_name: "Nizam Digital Utama",
      selected_template_id: "minimal-clean",
      created_at: "2026-12-10T09:00:00Z",
      updated_at: "2026-12-23T10:00:00Z",
      tenant: { id: "t-nizam", name: "Nizam Digital Solution", slug: "nizam-digital", status: "active" },
      owner: { id: "u-nizam", name: "Mohd Nizam", email: "nizam@contoh.my", account_status: "active" },
      publication_status: "published" as const,
      public_url: "https://nizam-digital.gosme.my",
      subdomain_slug: "nizam-digital",
      releases_count: 2,
      latest_generation_status: "completed",
    },
    {
      project_id: "proj_empty",
      public_id: "pub_2",
      tenant_id: "t-faris",
      display_name: "Faris Draf Kosong",
      selected_template_id: "food-restaurant",
      created_at: "2026-12-20T09:00:00Z",
      updated_at: "2026-12-20T09:00:00Z",
      tenant: { id: "t-faris", name: "Faris Bistro", slug: "faris-bistro", status: "active" },
      owner: { id: "u-faris", name: "Ahmad Faris", email: "faris@contoh.my", account_status: "active" },
      publication_status: "draft" as const,
      public_url: null,
      subdomain_slug: null,
      releases_count: 0,
      latest_generation_status: null,
    },
  ],
  meta: {
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 2,
  },
  templates: TEMPLATES,
};

const LIVE_DETAIL = {
  data: {
    ...SAMPLE_LIST.data[0],
    publication: {
      id: "pub-rec-1",
      slug: "nizam-digital",
      parent_host: "gosme.my",
      public_url: "https://nizam-digital.gosme.my",
      active_release_id: "rel-1",
      updated_at: "2026-12-23T10:00:00Z",
    },
    latest_release: {
      id: "rel-1",
      total_bytes: 24576,
      created_at: "2026-12-23T09:50:00Z",
    },
    generations_count: 2,
    latest_generation: {
      id: "gen-1",
      status: "completed",
      created_at: "2026-12-23T09:45:00Z",
      completed_at: "2026-12-23T09:47:00Z",
    },
    recent_activity: [
      {
        id: "ev-1",
        action: "project.published",
        actor_name: "Admin Sistem",
        actor_email: "admin@gosme.my",
        reason: "Semakan akhir selesai",
        slug: "nizam-digital",
        created_at: "2026-12-23T10:00:00Z",
      },
    ],
    deletion_eligibility: {
      can_delete: false,
      blocking_reasons: [
        "Laman web sedang diterbitkan secara aktif. Batalkan penerbitan terlebih dahulu.",
        "Laman web mempunyai rekod keluaran (release) yang masih tersimpan.",
      ],
      counts: {
        active_publications: 1,
        unpublished_publications: 0,
        site_releases: 2,
        active_generations: 0,
        generations: 2,
      },
    },
  },
};

const EMPTY_DETAIL = {
  data: {
    ...SAMPLE_LIST.data[1],
    publication: null,
    latest_release: null,
    generations_count: 0,
    latest_generation: null,
    recent_activity: [],
    deletion_eligibility: {
      can_delete: true,
      blocking_reasons: [],
      counts: {
        active_publications: 0,
        unpublished_publications: 0,
        site_releases: 0,
        active_generations: 0,
        generations: 0,
      },
    },
  },
};

function renderRoutes(initialEntry: string) {
  return render(
    <ToastProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="/users/:userId" element={<div>Halaman Pelanggan</div>} />
          <Route path="/tenants/:tenantId" element={<div>Halaman Akaun Perniagaan</div>} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  );
}

describe("ProjectsPage & ProjectDetailPage (Fasa E)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.current = ADMIN_ME;
    apiMocks.paginated.mockResolvedValue({
      data: [{ id: "t-nizam", name: "Nizam Digital Solution", status: "active" }],
      meta: { current_page: 1, last_page: 1, per_page: 100, total: 1 },
    });
    apiMocks.get.mockImplementation((path: string) => {
      if (path === "/projects") return Promise.resolve(SAMPLE_LIST);
      if (path === "/projects/proj_live") return Promise.resolve(LIVE_DETAIL);
      if (path === "/projects/proj_empty") return Promise.resolve(EMPTY_DETAIL);
      return Promise.reject(new Error("Unexpected GET " + path));
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("renders global website list, filters, ?tenantId pill, and zero 'Tenant' UI text", async () => {
    renderRoutes("/projects?tenantId=t-nizam");

    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Utama").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText("Diterbitkan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Draf").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Penjanaan Selesai").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Belum Dijana").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Buang penapis Akaun Perniagaan")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    fireEvent.change(screen.getByLabelText("Penapis Status Penerbitan"), {
      target: { value: "published" },
    });
    await waitFor(() => {
      expect(apiMocks.get).toHaveBeenCalledWith(
        "/projects",
        expect.objectContaining({ publication_status: "published", tenant_id: "t-nizam" }),
      );
    });
  });

  it("hides mutation actions for SUPPORT role", async () => {
    authState.current = SUPPORT_ME;
    renderRoutes("/projects");

    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Utama").length).toBeGreaterThan(0);
    });

    expect(screen.queryByRole("button", { name: /Tambah Laman Web/i })).toBeNull();
    const menuButtons = screen.getAllByRole("button", { name: /Tindakan untuk Nizam Digital Utama/i });
    fireEvent.click(menuButtons[0]);
    expect(screen.getByRole("menuitem", { name: /Lihat Butiran/i })).toBeTruthy();
    expect(screen.queryByRole("menuitem", { name: /Batalkan Penerbitan/i })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /Padam Laman Web/i })).toBeNull();
  });

  it("creates a website manually through CreateWebsiteDialog", async () => {
    apiMocks.post.mockResolvedValue({
      data: {
        project_id: "proj_new",
        display_name: "Kafe Farhan",
        tenant_id: "t-nizam",
        selected_template_id: "minimal-clean",
      },
    });

    renderRoutes("/projects");
    await waitFor(() => {
      expect(screen.getAllByText("Nizam Digital Utama").length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole("button", { name: /Tambah Laman Web/i }));
    const dialog = screen.getByRole("dialog");

    await waitFor(() => {
      expect(within(dialog).getByLabelText(/Akaun Perniagaan/i)).toBeTruthy();
    });

    fireEvent.change(within(dialog).getByLabelText(/Nama Laman Web/i), {
      target: { value: "Kafe Farhan" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /Cipta Laman Web/i }));

    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith("/tenants/t-nizam/projects", {
        display_name: "Kafe Farhan",
        selected_template_id: "minimal-clean",
      });
    });
    await waitFor(() => {
      expect(screen.getAllByText(/Laman web berjaya ditambah/i).length).toBeGreaterThan(0);
    });
  });

  it("renders website detail, blocks unsafe delete for SUPER_ADMIN, hides delete for ADMIN, and allows unpublish", async () => {
    apiMocks.post.mockResolvedValue({ message: "Penerbitan laman web telah dibatalkan." });
    apiMocks.patch.mockResolvedValue({ data: { display_name: "Nizam Baharu" } });

    // Regular ADMIN retains unpublish/edit but does NOT see Padam Kekal
    authState.current = ADMIN_ME;
    const { unmount } = renderRoutes("/projects/proj_live");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Nizam Digital Utama" })).toBeTruthy();
    });
    expect(screen.queryByRole("button", { name: /Padam Kekal/i })).toBeNull();
    unmount();

    // SUPER_ADMIN sees Padam Kekal -> blocked dialog when force delete is unavailable
    authState.current = SUPER_ADMIN_ME;
    renderRoutes("/projects/proj_live");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Nizam Digital Utama" })).toBeTruthy();
    });

    expect(screen.getByRole("link", { name: /Lihat Profil Pelanggan/i }).getAttribute("href")).toBe(
      "/users/u-nizam",
    );
    expect(screen.getByRole("link", { name: /Lihat Akaun Perniagaan/i }).getAttribute("href")).toBe(
      "/tenants/t-nizam",
    );
    expect(screen.getByText("Laman web diterbitkan")).toBeTruthy();
    expect(document.body.textContent ?? "").not.toMatch(/\btenant(s)?\b/i);

    // Safe delete blocked -> offer unpublish
    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const blockedDialog = screen.getByRole("dialog");
    expect(within(blockedDialog).getByText(/Pemadaman Kekal Disekat/i)).toBeTruthy();
    fireEvent.click(
      within(blockedDialog).getByRole("button", { name: /Batalkan Penerbitan Sebaliknya/i }),
    );

    const unpubDialog = screen.getByRole("dialog");
    fireEvent.click(within(unpubDialog).getByRole("button", { name: /Batalkan Penerbitan/i }));
    await waitFor(() => {
      expect(apiMocks.post).toHaveBeenCalledWith(
        "/projects/proj_live/unpublish",
        expect.objectContaining({ reason: expect.any(String) }),
      );
    });
  });

  it("allows safe delete of eligible empty draft for SUPER_ADMIN only after exact name confirmation", async () => {
    apiMocks.delete.mockResolvedValue({ message: "Projek dipadam." });
    authState.current = SUPER_ADMIN_ME;

    renderRoutes("/projects/proj_empty");
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Faris Draf Kosong" })).toBeTruthy();
    });

    fireEvent.click(screen.getByRole("button", { name: /Padam Kekal/i }));
    const dialog = screen.getByRole("dialog");
    const confirmBtn = within(dialog).getByRole("button", { name: /Padam Kekal/i }) as HTMLButtonElement;
    expect(confirmBtn.disabled).toBe(true);

    fireEvent.change(within(dialog).getByPlaceholderText("Faris Draf Kosong"), {
      target: { value: "Faris Draf Kosong" },
    });
    expect(confirmBtn.disabled).toBe(false);

    fireEvent.click(confirmBtn);
    await waitFor(() => {
      expect(apiMocks.delete).toHaveBeenCalledWith(
        "/projects/proj_empty",
        expect.objectContaining({ reason: expect.any(String) }),
      );
    });
  });
});
