// pragma: allowlist secret
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clearSession, readSession } from "@/lib/platformStaffSession";

vi.mock("@/lib/platformStaffApi", () => ({
  platformStaffApi: {
    me: vi.fn().mockResolvedValue({
      user: { id: "u1", email: "a@b.com", email_verified: true, account_status: "active" },
      staff: { id: "s1", platform_role: "ADMIN", status: "active" }, // pragma: allowlist secret
      permissions: ["users.view"],
    }),
    login: vi.fn().mockResolvedValue({
      token: "tok-1",
      platform_role: "ADMIN", // pragma: allowlist secret
      staff: { id: "s1", platform_role: "ADMIN", status: "active" }, // pragma: allowlist secret
    }),
    logout: vi.fn().mockResolvedValue({ message: "ok" }),
  },
}));

import { platformStaffApi } from "@/lib/platformStaffApi";
import { PlatformStaffAuthProvider, usePlatformStaffAuth } from "./PlatformStaffAuthProvider";

function Probe() {
  const { me, loading } = usePlatformStaffAuth();
  if (loading) return <div>loading</div>;
  return <div>{me?.user.email ?? "none"}</div>;
}

describe("PlatformStaffAuthProvider", () => {
  afterEach(() => {
    clearSession();
    vi.clearAllMocks();
  });

  it("loads /me when session token exists", async () => {
    const { writeSession } = await import("@/lib/platformStaffSession");
    writeSession({ token: "existing" });
    render(
      <PlatformStaffAuthProvider>
        <Probe />
      </PlatformStaffAuthProvider>,
    );
    await waitFor(() => expect(platformStaffApi.me).toHaveBeenCalled());
    await waitFor(() => {
      expect(document.body.textContent).toContain("a@b.com");
    });
  });

  it("logout clears sessionStorage token", async () => {
    const { writeSession } = await import("@/lib/platformStaffSession");
    writeSession({ token: "x" });
    function LogoutProbe() {
      const { logout } = usePlatformStaffAuth();
      return (
        <button type="button" onClick={() => void logout()}>
          out
        </button>
      );
    }
    render(
      <PlatformStaffAuthProvider>
        <LogoutProbe />
      </PlatformStaffAuthProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "out" }));
    await waitFor(() => expect(readSession()).toBeNull());
  });

  it("login stores token in sessionStorage then refreshes me", async () => {
    const auth = { login: null as ((e: string, p: string) => Promise<void>) | null };
    function LoginProbe() {
      const a = usePlatformStaffAuth();
      auth.login = a.login;
      return null;
    }
    render(
      <PlatformStaffAuthProvider>
        <LoginProbe />
      </PlatformStaffAuthProvider>,
    );
    await waitFor(() => expect(auth.login).toBeTruthy());
    await auth.login!("a@b.com", "secret");
    expect(readSession()?.token).toBe("tok-1");
    expect(platformStaffApi.login).toHaveBeenCalledWith("a@b.com", "secret");
  });
});