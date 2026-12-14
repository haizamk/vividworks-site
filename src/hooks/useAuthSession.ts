import { useSyncExternalStore } from "react";
import { getAuthSession, subscribeAuthSession, type AuthSession } from "../lib/authSession.ts";

function getSessionSnapshot(): AuthSession | null {
  return getAuthSession();
}

export function useAuthSession(): AuthSession | null {
  return useSyncExternalStore(subscribeAuthSession, getSessionSnapshot, () => null);
}