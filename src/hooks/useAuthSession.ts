import { useSyncExternalStore } from "react";
import { getAuthSession, subscribeAuthSession, type AuthSession } from "../lib/authSession.ts";

function sessionSignature(session: AuthSession | null): string {
  if (!session) return "";
  return `${session.token}\0${session.email}\0${String(session.emailVerified)}`;
}

let snapshotCache: { signature: string; session: AuthSession | null } = {
  signature: "__unset__",
  session: null,
};

/** useSyncExternalStore requires referential stability when session data is unchanged. */
function getSessionSnapshot(): AuthSession | null {
  const parsed = getAuthSession();
  const signature = sessionSignature(parsed);
  if (signature === snapshotCache.signature) {
    return snapshotCache.session;
  }
  snapshotCache = { signature, session: parsed };
  return parsed;
}

export function useAuthSession(): AuthSession | null {
  return useSyncExternalStore(subscribeAuthSession, getSessionSnapshot, () => null);
}