import { useCallback, useEffect, useState } from "react";
import { IdentityApiError, laravelIdentityApiBase } from "../lib/identityApi.ts";
import { listProjects, type ProjectListResult } from "../lib/projectApi.ts";
import { getAuthSession } from "../lib/authSession.ts";

type ListState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; result: ProjectListResult }
  | { kind: "error"; message: string };

export function useBackendProjectList() {
  const [state, setState] = useState<ListState>({ kind: "idle" });
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const session = getAuthSession();

  const refresh = useCallback(async () => {
    if (!apiConfigured || !session?.token) {
      setState({ kind: "idle" });
      return;
    }
    setState({ kind: "loading" });
    try {
      const result = await listProjects();
      setState({ kind: "ready", result });
    } catch (error) {
      const message =
        error instanceof IdentityApiError ? error.message : "Gagal memuatkan senarai projek.";
      setState({ kind: "error", message });
    }
  }, [apiConfigured, session?.token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { state, refresh, apiConfigured, authenticated: Boolean(session?.token) };
}