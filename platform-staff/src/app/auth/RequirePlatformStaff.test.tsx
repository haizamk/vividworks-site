// pragma: allowlist secret
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { RequireNavPermission } from "./RequirePlatformStaff";

vi.mock("./PlatformStaffAuthProvider", () => ({
  usePlatformStaffAuth: () => ({
    me: {
      user: { id: "u1", email: "s@e.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: "SUPPORT", status: "active" },
      permissions: ["users.view"],
    },
    loading: false,
    error: null,
    refresh: async () => {},
    login: async () => {},
    logout: async () => {},
  }),
}));

describe("RequireNavPermission", () => {
  it("blocks direct URL access to unauthorized staff section", () => {
    render(
      <MemoryRouter initialEntries={["/staff"]}>
        <Routes>
          <Route element={<RequireNavPermission navPath="/staff" />}>
            <Route path="staff" element={<div>Secret staff</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText(/do not have access/i)).toBeTruthy();
    expect(screen.queryByText("Secret staff")).not.toBeTruthy();
  });
});