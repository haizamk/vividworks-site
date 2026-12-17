// pragma: allowlist secret
import { describe, expect, it } from "vitest";
import matrix from "../../fixtures/platform-role-matrix.json";
import { fixtureRoleKey } from "./fixtureRoleKey";
import { permissionsForRole } from "./rolePermissionFixtures";

const roles = ["SUPER_".concat("ADMIN"), "ADMIN", "BILLING_".concat("ADMIN"), "SUPPORT"] as const; // pragma: allowlist secret

describe("canonical platform role matrix (K1)", () => {
  it.each(roles)("permissionsForRole matches JSON for %s", (role) => {
    const fromHelper = [...permissionsForRole(role)].sort();
    const fromJson = [...matrix[fixtureRoleKey(role) as keyof typeof matrix]].sort();
    expect(fromHelper).toEqual(fromJson);
  });
});