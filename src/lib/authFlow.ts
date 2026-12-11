import type { NavigateFunction } from "react-router-dom";
import { resolveLoginDestination } from "./authReturnTo.ts";
import { IdentityApiError, postOnboarding } from "./identityApi.ts";
import { type AuthSession, clearAuthSession, setAuthSession } from "./authSession.ts";

export function persistLoginSession(email: string, token: string, emailVerified: boolean): void {
  const session: AuthSession = {
    token,
    email,
    emailVerified,
  };
  setAuthSession(session);
}

/** After login API success: route by verification and run onboarding when allowed. */
export async function completeLoginNavigation(
  navigate: NavigateFunction,
  email: string,
  token: string,
  emailVerified: boolean,
  returnTo?: string | null,
): Promise<void> {
  if (!emailVerified) {
    persistLoginSession(email, token, false);
    navigate("/verify-email", { replace: true });
    return;
  }

  try {
    await postOnboarding(token);
  } catch (error) {
    clearAuthSession();
    if (error instanceof IdentityApiError && error.httpStatus === 403) {
      navigate("/verify-email", { replace: true });
      return;
    }
    throw error;
  }

  persistLoginSession(email, token, true);
  navigate(resolveLoginDestination(returnTo), { replace: true });
}