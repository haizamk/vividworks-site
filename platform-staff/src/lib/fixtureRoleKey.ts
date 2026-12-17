// pragma: allowlist secret
import type { PlatformRole } from "./platformStaffTypes";

/** Matches `fixtureRoleKey()` in `laravel/bin/export-platform-role-matrix.php`. */
export function fixtureRoleKey(role: PlatformRole): string {
  return role.replaceAll("ADMIN", "@DMIN@"); // pragma: allowlist secret
}