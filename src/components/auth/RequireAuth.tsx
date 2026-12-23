import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { rememberAuthReturnTo } from "../../lib/authReturnTo.ts";
import { getAuthSession } from "../../lib/authSession.ts";
import { laravelIdentityApiBase } from "../../lib/identityApi.ts";

type RequireAuthProps = {
  children: ReactNode;
  requireVerified?: boolean;
};

export function RequireAuth({ children, requireVerified = true }: RequireAuthProps) {
  const location = useLocation();
  const session = getAuthSession();
  const devDemoMode = import.meta.env.DEV && laravelIdentityApiBase().length === 0;

  if (devDemoMode) {
    return children;
  }

  if (!session?.token) {
    const from = `${location.pathname}${location.search}`;
    rememberAuthReturnTo(from);
    return <Navigate to="/login" replace state={{ from }} />;
  }

  if (requireVerified && !session.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  return children;
}