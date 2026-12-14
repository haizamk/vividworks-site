import { useCallback, useEffect, useState } from "react";
import { fetchTenantProfile, IdentityApiError, laravelIdentityApiBase, type TenantProfile } from "../lib/identityApi.ts";

export type TenantProfileState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; profile: TenantProfile }
  | { kind: "error"; message: string };

export function useTenantProfile(enabled = true) {
  const [state, setState] = useState<TenantProfileState>({ kind: "idle" });

  const refresh = useCallback(async () => {
    if (!enabled || laravelIdentityApiBase().length === 0) {
      setState({ kind: "idle" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const profile = await fetchTenantProfile();
      setState({ kind: "ready", profile });
    } catch (error) {
      const message =
        error instanceof IdentityApiError ? error.message : "Gagal memuatkan slug tenant.";
      setState({ kind: "error", message });
    }
  }, [enabled]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const publishSlug =
    state.kind === "ready" && state.profile.onboarded && state.profile.slug
      ? state.profile.slug
      : null;

  return { state, refresh, publishSlug };
}