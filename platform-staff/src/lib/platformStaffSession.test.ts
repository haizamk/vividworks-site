// pragma: allowlist secret
import { afterEach, describe, expect, it } from "vitest";
import { seedStudioSession, STUDIO_KEY } from "@/test/setup";
import {
  PLATFORM_STAFF_SESSION_KEY,
  clearSession,
  readSession,
  writeSession,
} from "./platformStaffSession";

describe("platformStaffSession", () => {
  afterEach(() => {
    clearSession();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("stores token in sessionStorage only", () => {
    writeSession({ token: "abc" });
    expect(sessionStorage.getItem(PLATFORM_STAFF_SESSION_KEY)).toContain("abc");
    expect(localStorage.getItem(PLATFORM_STAFF_SESSION_KEY)).toBeNull();
    expect(readSession()?.token).toBe("abc");
  });

  it("clearSession removes staff session from sessionStorage", () => {
    writeSession({ token: "abc" });
    clearSession();
    expect(sessionStorage.getItem(PLATFORM_STAFF_SESSION_KEY)).toBeNull();
    expect(readSession()).toBeNull();
  });

  it("does not touch Studio localStorage session", () => {
    seedStudioSession();
    writeSession({ token: "platform" });
    clearSession();
    expect(localStorage.getItem(STUDIO_KEY)).toContain("studio-token");
    expect(sessionStorage.getItem(PLATFORM_STAFF_SESSION_KEY)).toBeNull();
  });
});