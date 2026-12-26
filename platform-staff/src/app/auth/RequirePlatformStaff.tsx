// pragma: allowlist secret
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { AccessDeniedState } from "@/components/ui/AccessDeniedState";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { canSeeNavItem, NAV_ITEMS } from "@/lib/platformStaffPermissions";
import { readSession } from "@/lib/platformStaffSession";
import { usePlatformStaffAuth } from "./PlatformStaffAuthProvider";

export function RequirePlatformStaff() {
  const { me, loading } = usePlatformStaffAuth();
  const location = useLocation();
  const session = readSession();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070D19] px-4 text-slate-300">
        <LoadingSkeleton variant="inline" label="Memuatkan sesi admin…" />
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
    return <AccessDeniedState />;
  }
  return <Outlet />;
}
