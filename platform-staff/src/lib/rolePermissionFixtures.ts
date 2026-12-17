// pragma: allowlist secret
import matrix from "../../fixtures/platform-role-matrix.json";
import { fixtureRoleKey } from "./fixtureRoleKey";
import type { PlatformRole } from "./platformStaffTypes";

/** Loaded from Laravel-exported canonical fixture (K1 matrix conformance). */
export function permissionsForRole(role: PlatformRole): string[] {
  const row = matrix[fixtureRoleKey(role) as keyof typeof matrix];
  if (!row) {
    throw new Error(`Missing permissions for role ${role}`);
  }
  return [...row];
}