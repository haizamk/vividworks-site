// pragma: allowlist secret
import { render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";

const paginated = vi.fn().mockResolvedValue({
  data: [{ id: "1", action: "test.action", actor_user_id: null, target_type: null, target_id: null, created_at: null }],
  meta: { current_page: 1, last_page: 1, per_page: 25, total: 1 },
});

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: { paginated },
}));

vi.mock("@/app/auth/PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: {
      user: { id: "u1", email: "s@e.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: "SUPPORT", status: "active" },
      permissions: permissionsForRole("SUPPORT"),
    },
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

describe("AuditPage", () => {
  beforeEach(() => {
    paginated.mockClear();
  });

  it("SUPPORT loads /audit-events/support only", async () => {
    const { AuditPage } = await import("./AuditPage");
    render(<AuditPage />);
    await waitFor(() => expect(paginated).toHaveBeenCalled());
    expect(paginated.mock.calls[0][0]).toBe("/audit-events/support");
  });
});