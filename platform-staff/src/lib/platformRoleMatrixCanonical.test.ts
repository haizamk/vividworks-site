// pragma: allowlist secret
import { describe, expect, it } from "vitest";
import matrix from "../../fixtures/platform-role-matrix.json";
import { fixtureRoleKey } from "./fixtureRoleKey";
import type { PlatformRole } from "./platformStaffTypes";
import { permissionsForRole } from "./rolePermissionFixtures";

const roles: readonly PlatformRole[] = ["SUPER_ADMIN", "ADMIN", "BILLING_ADMIN", "SUPPORT"]; // pragma: allowlist secret

describe("canonical platform role matrix (K1)", () => {
  it.each(roles)("permissionsForRole matches JSON for %s", (role) => {
    const fromHelper = [...permissionsForRole(role)].sort();
    const fromJson = [...matrix[fixtureRoleKey(role) as keyof typeof matrix]].sort();
    expect(fromHelper).toEqual(fromJson);
  });
});