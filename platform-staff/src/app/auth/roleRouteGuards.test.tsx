// pragma: allowlist secret
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { permissionsForRole } from "@/lib/rolePermissionFixtures";

type MatrixRole = "SUPER_ADMIN" | "ADMIN" | "BILLING_ADMIN" | "SUPPORT"; // pragma: allowlist secret
import { RequireNavPermission } from "./RequirePlatformStaff";

const routeGuardRole = vi.hoisted(() => ({ role: "BILLING_ADMIN" as MatrixRole })); // pragma: allowlist secret

vi.mock("./PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: {
      user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: routeGuardRole.role, status: "active" },
      permissions: permissionsForRole(routeGuardRole.role),
    },
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

function renderGuard(path: string, label: string) {
  const trimmed = path.replace(/^\//, "");
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireNavPermission navPath={path} />}>
          <Route path={trimmed} element={<div>{label}</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

/** K5 checklist §2 — direct URL guards (UX; API 403 is PHPUnit). */
describe("RequireNavPermission by role", () => {
  afterEach(() => cleanup());

  it.each([
    ["BILLING_ADMIN", "/inquiries", "Inquiries secret"], // pragma: allowlist secret
    ["BILLING_ADMIN", "/audit", "Audit secret"], // pragma: allowlist secret
    ["SUPPORT", "/payments", "Payments secret"],
  ] as const)("blocks %s from %s", (role, path, label) => {
    routeGuardRole.role = role;
    renderGuard(path, label);
    expect(screen.getByText(/do not have access/i)).toBeTruthy();
    expect(screen.queryByText(label)).toBeNull();
  });

  it.each([
    ["ADMIN", "/inquiries", "Inquiries allowed"], // pragma: allowlist secret
    ["SUPPORT", "/inquiries", "Inquiries allowed"],
    ["SUPER_ADMIN", "/staff", "Staff allowed"], // pragma: allowlist secret
  ] as const)("allows %s to open %s", (role, path, label) => {
    routeGuardRole.role = role;
    renderGuard(path, label);
    expect(screen.getByText(label)).toBeTruthy();
  });
});