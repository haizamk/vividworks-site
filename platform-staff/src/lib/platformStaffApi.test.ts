// pragma: allowlist secret
import { afterEach, describe, expect, it, vi } from "vitest";
import { PLATFORM_STAFF_SESSION_KEY, clearSession, writeSession } from "./platformStaffSession";

describe("platformStaffApi request handling", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearSession();
    sessionStorage.clear();
  });

  it("clears sessionStorage on 401 from /me", async () => {
    writeSession({ token: "stale-token" });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 401,
        text: async () => JSON.stringify({ message: "Unauthenticated." }),
      }),
    );
    const { platformStaffApi } = await import("./platformStaffApi");
    await expect(platformStaffApi.me()).rejects.toMatchObject({ status: 401 });
    expect(sessionStorage.getItem(PLATFORM_STAFF_SESSION_KEY)).toBeNull();
  });
});