import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getAuthSession } from "../../lib/authSession.ts";

type RequireAuthProps = {
  children: ReactNode;
  requireVerified?: boolean;
};

export function RequireAuth({ children, requireVerified = true }: RequireAuthProps) {
  const location = useLocation();
  const session = getAuthSession();

  if (!session?.token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireVerified && !session.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  return children;
}