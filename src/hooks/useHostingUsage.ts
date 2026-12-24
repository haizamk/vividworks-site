import { useCallback, useEffect, useState } from "react";
import { getAuthSession } from "../lib/authSession.ts";
import { fetchHostingUsage, type HostingUsagePayload } from "../lib/hostingUsageApi.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../lib/identityApi.ts";

export type HostingUsageState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; data: HostingUsagePayload }
  | { kind: "unavailable"; data: HostingUsagePayload }
  | { kind: "error"; message: string };

export function useHostingUsage(enabled = true, planCodeFallback = "starter") {
  const [state, setState] = useState<HostingUsageState>({ kind: "idle" });
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const session = getAuthSession();

  const refresh = useCallback(async () => {
    if (!enabled || !apiConfigured || !session?.token) {
      setState({ kind: "idle" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const data = await fetchHostingUsage(planCodeFallback);
      if (data.status === "unavailable") {
        setState({ kind: "unavailable", data });
      } else {
        setState({ kind: "ready", data });
      }
    } catch (error) {
      const message =
        error instanceof IdentityApiError
          ? error.message
          : "Gagal memuatkan maklumat penggunaan hosting.";
      setState({ kind: "error", message });
    }
  }, [enabled, apiConfigured, session?.token, planCodeFallback]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, refresh };
}
