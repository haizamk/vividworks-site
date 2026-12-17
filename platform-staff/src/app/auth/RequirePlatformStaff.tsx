// pragma: allowlist secret
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { usePlatformStaffAuth } from "./PlatformStaffAuthProvider";
import { readSession } from "@/lib/platformStaffSession";
import { canSeeNavItem, NAV_ITEMS } from "@/lib/platformStaffPermissions";

export function RequirePlatformStaff() {
  const { me, loading } = usePlatformStaffAuth();
  const location = useLocation();
  const session = readSession();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-slate-600">
        Loading session…
      </div>
    );
  }

  if (!me) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

/** Guard nested routes by nav permission (UX only; API enforces). */
export function RequireNavPermission({ navPath }: { navPath: string }) {
  const { me } = usePlatformStaffAuth();
  const item = NAV_ITEMS.find((n) => n.to === navPath);
  if (!me || !item || !canSeeNavItem(me, item)) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-amber-900">
        You do not have access to this section.
      </div>
    );
  }
  return <Outlet />;
}