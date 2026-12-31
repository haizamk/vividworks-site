import { useCallback, useEffect, useState } from "react";
import { getAuthSession } from "../lib/authSession.ts";
import { IdentityApiError, laravelIdentityApiBase } from "../lib/identityApi.ts";
import {
  enrichProjectListItems,
  isGenerationInProgress,
  listProjects,
  type ProjectListResult,
  type ProjectListStatusFilter,
  type ProjectListTypeFilter,
} from "../lib/projectApi.ts";

type ListState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ready"; result: ProjectListResult }
  | { kind: "error"; message: string };

const DEFAULT_PER_PAGE = 12;

export function useBackendProjectList(
  options: {
    perPage?: number;
    status?: ProjectListStatusFilter;
    type?: ProjectListTypeFilter;
    search?: string;
  } = {},
) {
  const perPage = options.perPage ?? DEFAULT_PER_PAGE;
  const status = options.status ?? "all";
  const type = options.type ?? "all";
  const search = options.search ?? "";
  const [page, setPage] = useState(1);
  const [state, setState] = useState<ListState>({ kind: "idle" });
  const apiConfigured = laravelIdentityApiBase().length > 0;
  const session = getAuthSession();

  const refresh = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (!apiConfigured || !session?.token) {
        setState({ kind: "idle" });
        return;
      }
      if (!opts.silent) {
        setState({ kind: "loading" });
      }
      try {
        const result = await listProjects({ page, perPage, status, type, search });
        const data = await enrichProjectListItems(result.data);
        setState({ kind: "ready", result: { ...result, data } });
      } catch (error) {
        const message =
          error instanceof IdentityApiError ? error.message : "Gagal memuatkan senarai projek.";
        setState({ kind: "error", message });
      }
    },
    [apiConfigured, session?.token, page, perPage, status, type, search],
  );

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (state.kind !== "ready" || status === "trash") return;
    const polling = state.result.data.some((item) =>
      isGenerationInProgress(item.latest_generation?.status),
    );
    if (!polling) return;
    const handle = window.setInterval(() => {
      void refresh({ silent: true });
    }, 12_000);
    return () => window.clearInterval(handle);
  }, [refresh, state, status]);

  const hasInProgress =
    state.kind === "ready" &&
    status !== "trash" &&
    state.result.data.some((item) => isGenerationInProgress(item.latest_generation?.status));

  return {
    state,
    refresh,
    page,
    setPage,
    perPage,
    apiConfigured,
    authenticated: Boolean(session?.token),
    hasInProgress,
  };
}
