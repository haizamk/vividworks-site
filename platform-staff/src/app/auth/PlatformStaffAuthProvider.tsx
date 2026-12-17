// pragma: allowlist secret
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { platformStaffApi } from "@/lib/platformStaffApi";
import { clearSession, readSession, writeSession } from "@/lib/platformStaffSession";
import type { ApiError, MeResponse } from "@/lib/platformStaffTypes";

type AuthState = {
  me: MeResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function PlatformStaffAuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const session = readSession();
    if (!session) {
      setMe(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const next = await platformStaffApi.me();
      setMe(next);
    } catch (e) {
      const err = e as ApiError;
      setMe(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (email: string, password: string) => {
      setError(null);
      const res = await platformStaffApi.login(email, password);
      writeSession({ token: res.token });
      await refresh();
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    try {
      await platformStaffApi.logout();
    } catch {
      /* token may already be invalid */
    }
    clearSession();
    setMe(null);
  }, []);

  const value = useMemo(
    () => ({ me, loading, error, refresh, login, logout }),
    [me, loading, error, refresh, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function usePlatformStaffAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("usePlatformStaffAuth outside provider");
  return ctx;
}